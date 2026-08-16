import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeetingQuestionTrigger } from '../../../dist-electron/electron/audio/meetingQuestionTrigger.js';

test('passes every finalized interviewer utterance, including statement-style questions', () => {
  const trigger = new MeetingQuestionTrigger();

  // Statement-form questions that previously failed the keyword gate still pass.
  assert.equal(trigger.accept({ speaker: 'interviewer', text: "I'd like to hear about your project", confidence: 0.9, final: true, now: 1000 }), true);
  assert.equal(trigger.accept({ speaker: 'interviewer', text: '我想了解一下你的项目经验', confidence: 0.9, final: true, now: 2000 }), true);
  // Ordinary narration also passes — the AI decides what is answerable.
  assert.equal(trigger.accept({ speaker: 'interviewer', text: 'We will discuss the deployment plan next.', confidence: 0.9, final: true, now: 3000 }), true);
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
  assert.equal(trigger.accept({ speaker: 'interviewer', text: '   ', confidence: 0.9, final: true, now: 4000 }), false);
});
