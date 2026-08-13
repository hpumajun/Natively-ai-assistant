import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '../../..');
const nativeSource = fs.readFileSync(
  path.join(repoRoot, 'native-module/src/lib.rs'),
  'utf8',
);

function methodBody(source, implName, methodName) {
  const implStart = source.indexOf(`impl ${implName}`);
  assert.notEqual(implStart, -1, `missing impl ${implName}`);
  const methodStart = source.indexOf(`pub fn ${methodName}`, implStart);
  assert.notEqual(methodStart, -1, `missing ${implName}::${methodName}`);

  const nextMethod = source.indexOf('\n    #[napi]', methodStart + 1);
  return source.slice(methodStart, nextMethod === -1 ? source.length : nextMethod);
}

test('MicrophoneCapture constructor does not open a CPAL input stream', () => {
  const constructor = methodBody(nativeSource, 'MicrophoneCapture', 'new');

  assert.doesNotMatch(
    constructor,
    /MicrophoneStream::new\s*\(/,
    'constructing the N-API wrapper must not claim the macOS microphone',
  );
});

test('MicrophoneCapture creates the CPAL input stream only from start', () => {
  const start = methodBody(nativeSource, 'MicrophoneCapture', 'start');

  assert.match(
    start,
    /MicrophoneStream::new\s*\(/,
    'meeting capture must still create the input stream when explicitly started',
  );
});
