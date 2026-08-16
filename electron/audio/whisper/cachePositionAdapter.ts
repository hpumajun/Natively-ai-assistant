/**
 * Compatibility adapter for ONNX Whisper decoders exported with the
 * `cache_position` input. Transformers.js 3.x/4.x does not add this input for
 * Whisper generation, although some merged decoder graphs require it.
 */

type TensorConstructor = new (
  type: string,
  data: BigInt64Array,
  dims: number[],
) => any;

function firstPastTensor(pastKeyValues: unknown): { dims?: number[] } | null {
  if (!pastKeyValues || typeof pastKeyValues !== 'object') return null;
  const entries = Object.entries(pastKeyValues as Record<string, unknown>);
  const preferred = entries.find(([name]) => /decoder\.key$/.test(name));
  const values = preferred ? [preferred[1]] : entries.map(([, value]) => value);
  for (const value of values) {
    if (value && typeof value === 'object' && Array.isArray((value as any).dims)) {
      return value as { dims: number[] };
    }
  }
  return null;
}

/** Build the decoder positions for the current token batch. */
export function createCachePositionTensor(
  pastKeyValues: unknown,
  decoderInputIds: { dims?: number[] } | null | undefined,
  Tensor: TensorConstructor,
): any {
  const past = firstPastTensor(pastKeyValues);
  const pastLength = past?.dims?.length ? Number(past.dims[past.dims.length - 2]) : 0;
  const sequenceLength = decoderInputIds?.dims?.length
    ? Number(decoderInputIds.dims[decoderInputIds.dims.length - 1])
    : 0;

  if (!Number.isInteger(pastLength) || pastLength < 0) {
    throw new Error(`Invalid Whisper past-key sequence length: ${pastLength}`);
  }
  if (!Number.isInteger(sequenceLength) || sequenceLength <= 0) {
    throw new Error(`Invalid Whisper decoder sequence length: ${sequenceLength}`);
  }

  return new Tensor(
    'int64',
    BigInt64Array.from(
      { length: sequenceLength },
      (_, index) => BigInt(pastLength + index),
    ),
    [sequenceLength],
  );
}

/**
 * Install the adapter only when the loaded decoder explicitly declares the
 * input. Legacy Whisper, Moonshine, and other models therefore keep their
 * original generation path unchanged.
 */
export function installCachePositionAdapter(model: any, Tensor: TensorConstructor): boolean {
  const sessions = Object.values(model?.sessions ?? {}) as any[];
  const requiresCachePosition = sessions.some((session) =>
    Array.isArray(session?.inputNames) && session.inputNames.includes('cache_position'),
  );
  if (!requiresCachePosition) return false;

  if (model.__nativelyCachePositionAdapterInstalled) return true;
  if (typeof model._prepare_inputs_for_generation !== 'function') {
    throw new Error('Whisper model does not expose generation input preparation');
  }

  const originalPrepare = model._prepare_inputs_for_generation;
  model.forward_params = Array.isArray(model.forward_params)
    ? [...model.forward_params]
    : [];
  if (!model.forward_params.includes('cache_position')) {
    model.forward_params.push('cache_position');
  }

  model._prepare_inputs_for_generation = (
    self: any,
    inputIds: any,
    modelInputs: any,
    generationConfig: any,
  ) => {
    const output = originalPrepare(self, inputIds, modelInputs, generationConfig);
    const decoderInputIds = output.decoder_input_ids ?? output.input_ids ?? inputIds;
    output.cache_position = createCachePositionTensor(
      output.past_key_values,
      decoderInputIds,
      Tensor,
    );
    return output;
  };
  model.__nativelyCachePositionAdapterInstalled = true;
  return true;
}
