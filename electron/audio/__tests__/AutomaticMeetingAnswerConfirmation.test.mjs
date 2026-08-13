import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const source = fs.readFileSync(path.resolve('electron/main.ts'), 'utf8');
const ipcSource = fs.readFileSync(path.resolve('electron/ipcHandlers.ts'), 'utf8');

test('main broadcasts a meeting question candidate instead of immediately answering', () => {
  const triggerStart = source.indexOf('meetingQuestionTrigger.accept');
  const triggerEnd = source.indexOf('emitMeetingQuestionCandidate', triggerStart);
  assert.ok(triggerStart >= 0 && triggerEnd > triggerStart);
  const block = source.slice(triggerStart, triggerEnd + 'emitMeetingQuestionCandidate'.length);

  assert.match(
    block,
    /this\.emitMeetingQuestionCandidate/,
    'system audio questions must first enter the confirmation-candidate path',
  );
  assert.doesNotMatch(
    block,
    /handleSuggestionTrigger\(/,
    'system audio questions must not call the answer engine before user confirmation',
  );
});

test('main provides a confirmed-question IPC path that drives the answer engine', () => {
  assert.match(
    ipcSource,
    /safeHandle\(['"]meeting-question-confirm['"][\s\S]{0,220}appState\.confirmMeetingQuestion\(/,
    'the renderer confirmation action must reach AppState.confirmMeetingQuestion',
  );
  assert.match(
    source,
    /public\s+confirmMeetingQuestion\([\s\S]{0,1200}handleSuggestionTrigger\(/,
    'the confirmed AppState path must route to the existing answer engine',
  );
  assert.match(
    source,
    /sendToMeetingSurfaces\(['"]meeting-question-candidate['"]/, 
    'the candidate path must publish the confirmation event to meeting surfaces',
  );
});
