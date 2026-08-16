export type SttTone = 'ok' | 'warn' | 'error';

export interface SttPillVisibilityParams {
  tone: SttTone;
  audioFailureBannerActive: boolean;
  sttUserStatus: string;
  sttInterviewerStatus: string;
  isMeetingActive: boolean;
}

/**
 * Decides whether the rolling-transcript STT status pill renders.
 *
 * The neutral 'awaiting-audio' state ("Listening for audio…") is suppressed
 * outside a meeting — it added a pill on every launch and padded the top
 * section vs. the prior build. During an active meeting it must render,
 * otherwise a channel that never leaves 'awaiting-audio' (system-audio
 * silence, or a cold-loading local Whisper model) shows nothing at all.
 */
export function shouldShowSttSummaryPill(params: SttPillVisibilityParams): boolean {
  const { tone, audioFailureBannerActive, sttUserStatus, sttInterviewerStatus, isMeetingActive } = params;
  return (
    (tone === 'error' && !audioFailureBannerActive) ||
    sttUserStatus === 'reconnecting' ||
    sttInterviewerStatus === 'reconnecting' ||
    (isMeetingActive &&
      (sttUserStatus === 'awaiting-audio' || sttInterviewerStatus === 'awaiting-audio'))
  );
}
