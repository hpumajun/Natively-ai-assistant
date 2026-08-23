import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  formatConsoleTimestamp,
  installConsoleTimestamps,
} from '../../../dist-electron/electron/utils/consoleTimestamp.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');

test('formatConsoleTimestamp uses an unambiguous ISO-8601 UTC value', () => {
  assert.equal(
    formatConsoleTimestamp(new Date('2026-08-23T09:10:11.123Z')),
    '[2026-08-23T09:10:11.123Z]',
  );
});

test('installConsoleTimestamps prefixes output once and preserves arguments', () => {
  const original = console.log;
  const calls = [];
  console.log = (...args) => calls.push(args);

  try {
    installConsoleTimestamps();
    installConsoleTimestamps();
    console.log('message', { id: 7 });
  } finally {
    console.log = original;
  }

  assert.equal(calls.length, 1);
  assert.match(calls[0][0], /^\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\]$/);
  assert.equal(calls[0][1], 'message');
  assert.deepEqual(calls[0][2], { id: 7 });
});

test('main, preload, and every app worker install timestamps', () => {
  const entrypoints = [
    'electron/nativeArchGate.ts',
    'electron/preload.ts',
    'electron/audio/whisper/whisperWorker.ts',
    'electron/llm/intentClassifierWorker.ts',
    'electron/rag/localRerankerWorker.ts',
    'electron/rag/providers/localEmbeddingWorker.ts',
    'electron/rag/rerankerDownloadWorker.ts',
  ];

  for (const file of entrypoints) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(source, /installConsoleTimestamps\(\);/, `${file} must install timestamps`);
  }
});
