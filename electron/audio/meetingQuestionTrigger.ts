export interface MeetingTranscriptCandidate {
  speaker: string;
  text: string;
  confidence?: number;
  final: boolean;
  now?: number;
}

const DEFAULT_MIN_CONFIDENCE = 0.6;
const DEFAULT_DEDUP_WINDOW_MS = 10_000;

const ENGLISH_QUESTION_PATTERN = /\b(?:what|how|why|where|when|which|who|whose|can you|could you|would you|tell me|explain|describe|walk me through|talk me through|please explain)\b/i;
const CHINESE_QUESTION_PATTERN = /(什么|怎么|如何|为什么|为何|哪里|哪个|哪些|谁|是否|能否|可以吗|吗|呢|怎么样|是什么|有什么|有没有|请解释|解释一下|介绍一下|描述一下|说说)/u;

/**
 * Conservative, local-only question detection for finalized meeting speech.
 * It intentionally accepts common Chinese question forms without requiring a
 * question mark because speech-to-text often omits punctuation.
 */
export function isLikelyMeetingQuestion(text: string): boolean {
  const normalized = String(text ?? '').trim();
  if (!normalized || normalized.length < 3) return false;
  if (/[?？!]$/.test(normalized)) return true;
  return ENGLISH_QUESTION_PATTERN.test(normalized) || CHINESE_QUESTION_PATTERN.test(normalized);
}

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
    if (!isLikelyMeetingQuestion(candidate.text)) return false;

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
