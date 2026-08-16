import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowSttSummaryPill } from '../sttPillVisibility.ts';

const base = {
  tone: 'ok',
  audioFailureBannerActive: false,
  sttUserStatus: 'connected',
  sttInterviewerStatus: 'connected',
  isMeetingActive: false,
};

test('active meeting + awaiting-audio on either channel shows the pill', () => {
  assert.equal(
    shouldShowSttSummaryPill({ ...base, isMeetingActive: true, sttInterviewerStatus: 'awaiting-audio' }),
    true,
  );
  assert.equal(
    shouldShowSttSummaryPill({ ...base, isMeetingActive: true, sttUserStatus: 'awaiting-audio' }),
    true,
  );
});

test('inactive meeting + awaiting-audio stays suppressed', () => {
  assert.equal(
    shouldShowSttSummaryPill({ ...base, sttInterviewerStatus: 'awaiting-audio' }),
    false,
  );
});

test('error tone shows when no audio-capture-failure banner is active', () => {
  assert.equal(
    shouldShowSttSummaryPill({ ...base, tone: 'error' }),
    true,
  );
});

test('error tone is suppressed when the audio-capture-failure banner is active', () => {
  assert.equal(
    shouldShowSttSummaryPill({ ...base, tone: 'error', audioFailureBannerActive: true }),
    false,
  );
});

test('reconnecting shows regardless of meeting state', () => {
  assert.equal(
    shouldShowSttSummaryPill({ ...base, sttInterviewerStatus: 'reconnecting' }),
    true,
  );
  assert.equal(
    shouldShowSttSummaryPill({ ...base, sttUserStatus: 'reconnecting' }),
    true,
  );
});

test('fully healthy channels show nothing', () => {
  assert.equal(shouldShowSttSummaryPill(base), false);
  assert.equal(shouldShowSttSummaryPill({ ...base, isMeetingActive: true }), false);
});
