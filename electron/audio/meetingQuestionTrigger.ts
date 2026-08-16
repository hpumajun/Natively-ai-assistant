export interface MeetingTranscriptCandidate {
  speaker: string;
  text: string;
  confidence?: number;
  final: boolean;
  now?: number;
}

const DEFAULT_MIN_CONFIDENCE = 0.6;
const DEFAULT_DEDUP_WINDOW_MS = 10_000;

function fingerprint(text: string): string {
  return String(text ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}

/**
 * Keeps automatic meeting answers bounded and deterministic. The renderer's
 * manual microphone flow remains separate; only interviewer/system audio can
 * pass this gate.
 *
 * Every finalized interviewer segment passes — statement-style questions
 * ("I'd like to hear about your project") are just as actionable as
 * interrogatives, so the AI decides what is answerable instead of a local
 * keyword gate (2026-08-16). Dedup keeps overlapping VAD/LocalAgreement final
 * segments from re-triggering the same utterance.
 */
export class MeetingQuestionTrigger {
  private readonly minConfidence: number;
  private readonly dedupWindowMs: number;
  private lastAcceptedFingerprint = '';
  private lastAcceptedAt = 0;

  constructor(
    dedupWindowMs = DEFAULT_DEDUP_WINDOW_MS,
    minConfidence = DEFAULT_MIN_CONFIDENCE,
  ) {
    this.dedupWindowMs = Math.max(0, dedupWindowMs);
    this.minConfidence = minConfidence;
  }

  accept(candidate: MeetingTranscriptCandidate): boolean {
    if (candidate.speaker !== 'interviewer' || !candidate.final) return false;
    if ((candidate.confidence ?? 0) < this.minConfidence) return false;

    const now = candidate.now ?? Date.now();
    const currentFingerprint = fingerprint(candidate.text);
    if (!currentFingerprint) return false;
    if (
      currentFingerprint === this.lastAcceptedFingerprint &&
      now - this.lastAcceptedAt < this.dedupWindowMs
    ) {
      return false;
    }

    this.lastAcceptedFingerprint = currentFingerprint;
    this.lastAcceptedAt = now;
    return true;
  }

  reset(): void {
    this.lastAcceptedFingerprint = '';
    this.lastAcceptedAt = 0;
  }
}
