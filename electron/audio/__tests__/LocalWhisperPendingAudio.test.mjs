import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const source = fs.readFileSync(
  path.resolve('electron/audio/LocalWhisperSTT.ts'),
  'utf8',
);

test('LocalWhisper queues a final segment while the worker is still spawning', () => {
  const dispatchBody = source.slice(
    source.indexOf('private dispatchFinal'),
    source.indexOf('private sendTranscribe'),
  );

  assert.match(
    dispatchBody,
    /if \(!this\.worker\) \{[\s\S]*if \(this\.isActive\) this\.queuePendingAudio\(audio\)/,
    'audio must be retained when model startup has not created the worker yet',
  );
  assert.doesNotMatch(
    dispatchBody,
    /if \(!this\.worker\) return/,
    'a segment must not be discarded solely because worker creation is still in flight',
  );
  assert.match(
    dispatchBody,
    /private queuePendingAudio\(audio: Float32Array\): void[\s\S]*pendingAudio\.push\(audio\.slice\(\)\)/,
    'queued segments must be copied before the caller reuses its audio buffer',
  );
});
