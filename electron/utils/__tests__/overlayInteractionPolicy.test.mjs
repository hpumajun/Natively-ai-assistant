import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { shouldIgnoreOverlayAuxWindow } from '../../../dist-electron/electron/utils/overlayInteractionPolicy.js';

const windowHelperSource = fs.readFileSync(
  path.resolve('electron/WindowHelper.ts'),
  'utf8',
);

test('passthrough makes all remaining auxiliary windows click-through', () => {
  assert.equal(shouldIgnoreOverlayAuxWindow('pill', true), true);
  assert.equal(shouldIgnoreOverlayAuxWindow('resize-toggle', true), true);
});

test('all auxiliary controls remain interactive when passthrough is off', () => {
  for (const kind of ['pill', 'resize-toggle']) {
    assert.equal(shouldIgnoreOverlayAuxWindow(kind, false), false, kind);
  }
});

test('WindowHelper applies passthrough policy to the remaining auxiliary windows', () => {
  assert.match(
    windowHelperSource,
    /shouldIgnoreOverlayAuxWindow\(\s*auxKinds\.get\(w\)\s*\?\?\s*'pill'\s*,\s*passthrough\s*\)/,
    'WindowHelper must apply the passthrough policy to auxiliary windows',
  );
});

test('WindowHelper has no passthrough toggle window or renderer route', () => {
  assert.doesNotMatch(windowHelperSource, /passthroughToggleWindow/);
  assert.doesNotMatch(windowHelperSource, /overlay-passthrough-toggle/);
});
