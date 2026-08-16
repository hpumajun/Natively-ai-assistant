import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const compiledPath = path.resolve(
  __dirname,
  '../../../dist-electron/electron/audio/whisper/cachePositionAdapter.js',
);

if (!fs.existsSync(compiledPath)) {
  throw new Error(`Compiled file not found: ${compiledPath}`);
}

const { createCachePositionTensor, installCachePositionAdapter } =
  await import(pathToFileURL(compiledPath).href);

class FakeTensor {
  constructor(type, data, dims) {
    this.type = type;
    this.data = data;
    this.dims = dims;
  }
}

test('cache positions start at zero for the initial decoder prompt', () => {
  const tensor = createCachePositionTensor(null, { dims: [1, 4] }, FakeTensor);
  assert.equal(tensor.type, 'int64');
  assert.deepEqual(tensor.dims, [4]);
  assert.deepEqual([...tensor.data], [0n, 1n, 2n, 3n]);
});

test('cache positions continue after the cached decoder sequence', () => {
  const past = {
    'past_key_values.0.decoder.key': { dims: [1, 20, 4, 64] },
    'past_key_values.0.decoder.value': { dims: [1, 20, 4, 64] },
  };
  const tensor = createCachePositionTensor(past, { dims: [1, 1] }, FakeTensor);
  assert.deepEqual([...tensor.data], [4n]);
});

test('legacy decoder graphs do not receive the compatibility adapter', () => {
  const model = {
    sessions: { decoder_model_merged: { inputNames: ['input_ids'] } },
    forward_params: ['decoder_input_ids'],
  };
  assert.equal(installCachePositionAdapter(model, FakeTensor), false);
  assert.deepEqual(model.forward_params, ['decoder_input_ids']);
});

test('cache position is regenerated from the current cached sequence', () => {
  const model = {
    sessions: {
      decoder_model_merged: { inputNames: ['input_ids', 'cache_position'] },
    },
    forward_params: ['decoder_input_ids'],
    _prepare_inputs_for_generation: (_self, inputIds) => ({
      decoder_input_ids: inputIds,
      past_key_values: {
        'past_key_values.0.decoder.key': { dims: [1, 20, 4, 64] },
      },
    }),
  };
  installCachePositionAdapter(model, FakeTensor);
  const next = model._prepare_inputs_for_generation(model, { dims: [1, 1] }, {}, {});
  assert.deepEqual([...next.cache_position.data], [4n]);
});

test('Large Turbo-style decoder receives cache positions through generation preparation', () => {
  const originalPrepare = (_self, inputIds) => ({ decoder_input_ids: inputIds });
  const model = {
    sessions: {
      decoder_model_merged: {
        inputNames: ['input_ids', 'cache_position', 'use_cache_branch'],
      },
    },
    forward_params: ['decoder_input_ids'],
    _prepare_inputs_for_generation: originalPrepare,
  };
  assert.equal(installCachePositionAdapter(model, FakeTensor), true);
  assert.ok(model.forward_params.includes('cache_position'));
  const first = model._prepare_inputs_for_generation(model, { dims: [1, 4] }, {}, {});
  assert.deepEqual([...first.cache_position.data], [0n, 1n, 2n, 3n]);
});
