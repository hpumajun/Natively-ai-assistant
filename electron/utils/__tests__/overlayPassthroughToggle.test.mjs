import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const overlaySource = fs.readFileSync(
  path.resolve('src/components/OverlayAuxWindows.tsx'),
  'utf8',
);
const settingsSource = fs.readFileSync(
  path.resolve('src/components/SettingsOverlay.tsx'),
  'utf8',
);
const preloadSource = fs.readFileSync(
  path.resolve('electron/preload.ts'),
  'utf8',
);

test('overlay no longer renders a floating passthrough control', () => {
  assert.doesNotMatch(
    overlaySource,
    /setOverlayMousePassthrough|toggleOverlayMousePassthrough|overlay-passthrough-toggle|passthroughToggleWindow/,
    'the deleted floating passthrough button must not return through the auxiliary window route',
  );
});

test('settings passthrough control reconciles with the authoritative result', () => {
  assert.match(
    settingsSource,
    /setOverlayMousePassthrough\(newState\)[\s\S]*?then\(\(result\) => setIsMousePassthrough\(result\.enabled\)\)/,
    'the settings toggle must not remain optimistically enabled after a failed or stale request',
  );
});

test('preload exposes the authoritative enabled state for set requests', () => {
  assert.match(
    preloadSource,
    /setOverlayMousePassthrough: \(enabled: boolean\) => Promise<\{ success: boolean; enabled: boolean \}>/,
    'setOverlayMousePassthrough must expose the final state to the renderer',
  );
});
