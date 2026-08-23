import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const workerSource = fs.readFileSync(
  path.resolve('electron/audio/whisper/whisperWorker.ts'),
  'utf8',
);
const mainSource = fs.readFileSync(path.resolve('electron/main.ts'), 'utf8');

test('Whisper worker accepts canonical recognition-language keys from settings', () => {
  assert.match(workerSource, /'english-us': 'english'/);
  assert.match(workerSource, /'chinese': 'chinese'/);
  assert.match(workerSource, /if \(language\) opts\.language = language/);
});

test('non-English meetings do not use English-only per-channel models', () => {
  const createProvider = mainSource.slice(
    mainSource.indexOf("private createSTTProvider"),
    mainSource.indexOf("// Wire Transcript Events", mainSource.indexOf("private createSTTProvider")),
  );

  assert.match(createProvider, /isNonEnglish && englishOnlyModels\.has\(modelId\)/);
  assert.match(createProvider, /globalIsMultilingual/);
  assert.match(createProvider, /modelId = globalModel/);
});

test('manual Answer finalization has a bounded wait', () => {
  const finalizeMic = mainSource.slice(
    mainSource.indexOf('public async finalizeMicSTT'),
    mainSource.indexOf('/**', mainSource.indexOf('public async finalizeMicSTT')),
  );

  assert.match(finalizeMic, /Promise\.race\(\[finalize, timeoutPromise\]\)/);
  assert.match(finalizeMic, /setTimeout\(\(\) => \{/);
  assert.match(finalizeMic, /5000/);
});
