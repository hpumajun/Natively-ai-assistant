import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const presetPath = path.resolve(__dirname, '../../../dist-electron/electron/services/interviewerPreset.js');

const presetMod = await import(pathToFileURL(presetPath).href);

const {
  ensureInterviewerPreset,
  INTERVIEWER_PRESET_MODE_NAME,
  INTERVIEWER_PRESET_DEFAULT_CUSTOM_CONTEXT,
} = presetMod;

// In-memory fake of the ModesManager surface the preset uses. Mirrors the real
// row semantics: createMode inserts with empty customContext, updateMode writes
// custom_context, setActiveMode flips is_active.
function makeStore(initial = []) {
  const modes = initial.map((m) => ({ ...m }));
  return {
    modes,
    getModes() {
      return this.modes.map((m) => ({ id: m.id, name: m.name, templateType: m.templateType }));
    },
    createMode({ name, templateType }) {
      const id = `mode_${this.modes.length + 1}`;
      this.modes.push({ id, name, templateType, customContext: '', isActive: 0 });
      return { id };
    },
    updateMode(id, updates) {
      const m = this.modes.find((row) => row.id === id);
      if (!m) return;
      if (updates.customContext !== undefined) m.customContext = updates.customContext;
    },
    setActiveMode(id) {
      for (const m of this.modes) m.isActive = m.id === id ? 1 : 0;
    },
    find(id) {
      return this.modes.find((m) => m.id === id);
    },
    active() {
      return this.modes.find((m) => m.isActive === 1) ?? null;
    },
  };
}

test('first launch: creates the preset mode, seeds default context, forces it active', () => {
  const store = makeStore([{ id: 'mode_general', name: 'General', templateType: 'general' }]);
  const id = ensureInterviewerPreset(store);

  assert.ok(id, 'returns the preset mode id');
  const preset = store.find(id);
  assert.equal(preset.name, INTERVIEWER_PRESET_MODE_NAME);
  assert.equal(preset.templateType, 'general');
  assert.equal(preset.customContext, INTERVIEWER_PRESET_DEFAULT_CUSTOM_CONTEXT);
  assert.equal(store.active().id, id, 'preset mode is active after launch');
});

test('idempotent: existing preset is NOT re-created, customContext NOT overwritten, still forced active', () => {
  const edited = '用户自己编辑过的角色内容';
  const store = makeStore([
    { id: 'mode_general', name: 'General', templateType: 'general' },
    { id: 'mode_preset', name: INTERVIEWER_PRESET_MODE_NAME, templateType: 'general', customContext: edited, isActive: 0 },
  ]);
  const id = ensureInterviewerPreset(store);

  assert.equal(id, 'mode_preset');
  assert.equal(store.modes.length, 2, 'no new mode created');
  assert.equal(store.find('mode_preset').customContext, edited, 'user edits preserved');
  assert.equal(store.active().id, 'mode_preset');
});

test('force-activation: an already-active OTHER mode is overridden on every launch', () => {
  const store = makeStore([
    { id: 'mode_other', name: 'Sales', templateType: 'sales', customContext: '', isActive: 1 },
    { id: 'mode_preset', name: INTERVIEWER_PRESET_MODE_NAME, templateType: 'general', customContext: 'x', isActive: 0 },
  ]);
  ensureInterviewerPreset(store);

  assert.equal(store.active().id, 'mode_preset', 'preset steals activation from the other mode');
});

test('works with no General mode present', () => {
  const store = makeStore([]);
  const id = ensureInterviewerPreset(store);

  assert.ok(id);
  assert.equal(store.modes.length, 1);
  assert.equal(store.find(id).name, INTERVIEWER_PRESET_MODE_NAME);
  assert.equal(store.active().id, id);
});

test('preset mode name must differ from General so it is classified as a custom mode', () => {
  assert.notEqual(INTERVIEWER_PRESET_MODE_NAME, 'General');
});

test('default custom context stays under the 1200-char pinned-instruction cap', () => {
  assert.ok(
    INTERVIEWER_PRESET_DEFAULT_CUSTOM_CONTEXT.length <= 1200,
    `default context is ${INTERVIEWER_PRESET_DEFAULT_CUSTOM_CONTEXT.length} chars, must be <= 1200`,
  );
});
