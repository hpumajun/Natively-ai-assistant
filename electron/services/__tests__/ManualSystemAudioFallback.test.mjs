// Contract tests for the meeting-time manual system-audio fallback.
//
// These tests intentionally inspect the source boundary because AppState owns
// Electron windows, native audio handles, permissions, and STT providers. The
// focused contract is still behavioral: the fallback must be meeting-scoped,
// system-audio-only, and serialized.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mainSource = readFileSync(path.resolve(__dirname, '../../main.ts'), 'utf8');
const ipcSource = readFileSync(path.resolve(__dirname, '../../ipcHandlers.ts'), 'utf8');
const preloadSource = readFileSync(path.resolve(__dirname, '../../preload.ts'), 'utf8');
const typesSource = readFileSync(path.resolve(__dirname, '../../../src/types/electron.d.ts'), 'utf8');

test('manual system-audio fallback is exposed through the renderer contract', () => {
  assert.match(mainSource, /restartSystemAudioCapture\(\): Promise<\{ success: boolean; error\?: string \}>/);
  assert.match(ipcSource, /safeHandle\('restart-system-audio'/);
  assert.match(preloadSource, /restartSystemAudioCapture: \(\) => ipcRenderer\.invoke\('restart-system-audio'\)/);
  assert.match(typesSource, /restartSystemAudioCapture: \(\) => Promise<\{ success: boolean; error\?: string \}>/);
});

test('manual fallback is system-audio-only and serialized', () => {
  const start = mainSource.indexOf('public restartSystemAudioCapture()');
  assert.ok(start >= 0, 'AppState manual fallback method is missing');
  const end = mainSource.indexOf('\n  /**\n   * Default-output-device watcher.', start);
  const method = mainSource.slice(start, end);

  assert.match(method, /this\.isMeetingActive/);
  assert.match(method, /_manualSystemAudioRestartPromise/);
  assert.match(method, /oldCapture\?\.destroy/);
  assert.match(method, /new SystemAudioCapture/);
  assert.match(method, /wireSystemCapture/);
  assert.match(method, /googleSTT\?\.start/);
  assert.doesNotMatch(method, /microphoneCapture\?\.destroy/);
  assert.doesNotMatch(method, /new MicrophoneCapture/);
  assert.doesNotMatch(method, /googleSTT_User/);
});

test('manual fallback coalesces concurrent clicks onto one operation', () => {
  const field = mainSource.indexOf('_manualSystemAudioRestartPromise');
  const method = mainSource.indexOf('public restartSystemAudioCapture()', field);
  const methodEnd = mainSource.indexOf('\n  /**\n   * Default-output-device watcher.', method);
  const methodSource = mainSource.slice(method, methodEnd);
  const promiseReads = methodSource.match(/this\._manualSystemAudioRestartPromise/g) ?? [];
  assert.ok(promiseReads.length >= 3, 'expected in-flight promise read, assignment, and cleanup');
});
