import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isLikelyMeetingQuestion, MeetingQuestionTrigger } from '../../../dist-electron/electron/audio/meetingQuestionTrigger.js';

test('recognizes English and Chinese meeting questions without punctuation', () => {
  assert.equal(isLikelyMeetingQuestion('How does TCP establish a connection?'), true);
  assert.equal(isLikelyMeetingQuestion('TCP 的三次握手是怎么样的'), true);
  assert.equal(isLikelyMeetingQuestion('请解释一下这个接口的超时策略'), true);
});

test('does not auto-answer ordinary interviewer statements', () => {
  assert.equal(isLikelyMeetingQuestion('We will discuss the deployment plan next.'), false);
  assert.equal(isLikelyMeetingQuestion('The service uses TCP and Redis.'), false);
  assert.equal(isLikelyMeetingQuestion('好的'), false);
});

test('deduplicates repeated final segments from overlapping STT windows', () => {
  const trigger = new MeetingQuestionTrigger(10_000);
  const question = 'TCP 的三次握手是怎么样的';

  assert.equal(trigger.accept({ speaker: 'interviewer', text: question, confidence: 0.9, final: true, now: 1000 }), true);
  assert.equal(trigger.accept({ speaker: 'interviewer', text: question + '。', confidence: 0.9, final: true, now: 1500 }), false);
  assert.equal(trigger.accept({ speaker: 'user', text: question, confidence: 0.9, final: true, now: 2000 }), false);
  assert.equal(trigger.accept({ speaker: 'interviewer', text: question, confidence: 0.9, final: true, now: 12_000 }), true);
});

test('requires final, sufficiently confident interviewer speech', () => {
  const trigger = new MeetingQuestionTrigger();
  const question = 'How does TCP establish a connection?';

  assert.equal(trigger.accept({ speaker: 'interviewer', text: question, confidence: 0.9, final: false, now: 1000 }), false);
  assert.equal(trigger.accept({ speaker: 'interviewer', text: question, confidence: 0.49, final: true, now: 2000 }), false);
  assert.equal(trigger.accept({ speaker: 'interviewer', text: question, confidence: 0.8, final: true, now: 3000 }), true);
});
