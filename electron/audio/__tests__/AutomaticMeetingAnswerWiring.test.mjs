import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const source = fs.readFileSync(path.resolve('electron/main.ts'), 'utf8');

test('main wires finalized interviewer transcripts into the automatic answer gate', () => {
  assert.match(source, /meetingQuestionTrigger/);
  assert.match(source, /new MeetingQuestionTrigger\(/);
  assert.match(source, /speaker === 'interviewer'/);
  assert.match(source, /segment\.isFinal/);
  assert.match(source, /handleSuggestionTrigger\(/);
});

test('automatic meeting answers do not use the microphone/user transcript path', () => {
  const callbackStart = source.indexOf("stt.on('transcript'");
  const callbackEnd = source.indexOf("stt.on('error'", callbackStart);
  assert.ok(callbackStart >= 0 && callbackEnd > callbackStart);
  const callback = source.slice(callbackStart, callbackEnd);
  assert.match(callback, /speaker === 'interviewer'/);
  assert.doesNotMatch(callback, /speaker === 'user'[\s\S]{0,500}handleSuggestionTrigger/);
});
