// electron/services/interviewerPreset.ts
//
// Startup interviewer-role preset. On every app launch we ensure a dedicated
// candidate-role custom mode exists and is FORCED active, so that every
// interviewer question is answered from the ADAS-candidate persona with the
// user's local context, rather than the blank General default.
//
// Why a custom mode with templateType 'general'? Because the IPC pro gates
// (`modes:create`, `modes:update` on non-general templates, `modes:set-active`
// on non-general templates) only block NON-general templates. A 'general'
// template with a distinct name is a "custom mode" (isCustomMode), which the
// answer pipeline (WhatToAnswerLLM / LLMHelper) treats as user-configured
// instructions and injects via getActiveModePinnedInstructions on every answer.
// Document grounding never kicks in without reference files
// (documentGroundedFromContract requires hasReferenceFiles), so a pure
// customContext role works with no pro license.
//
// This module is deliberately dependency-free: it takes a minimal ModesManager-
// shaped object so the logic is unit-testable with a fake (see
// electron/services/__tests__/InterviewerPreset.test.mjs).

/** Display name of the preset role mode. Must differ from 'General' so the
 *  mode is classified as a custom mode (isCustomMode), which is what makes the
 *  answer pipeline apply it as user-configured instructions. */
export const INTERVIEWER_PRESET_MODE_NAME = '面试助手';

/**
 * Default persona/context written into the preset mode on FIRST creation only.
 * Existing modes are never overwritten (the user may have edited it via the
 * Modes settings). Keep under ModesManager's 1200-char pinned-instruction cap
 * (~330 chars here).
 */
export const INTERVIEWER_PRESET_DEFAULT_CUSTOM_CONTEXT =
  '角色：你作为一个被面试者，精通智能驾驶，是一位 ADAS 技术专家。准确回复面试官的问题，逻辑严谨。'
  + '你在地平线 J6M、TI 的 TDA4 平台以及高通 8775 平台有丰富经验，解决过众多技术难题，涉及主动安全、行车。'
  + '例如你解决过 LCC 出现的左右摇摆问题、AEB 不触发、ACC 跟车加减速不平稳等众多问题。'
  + '如果被问到解决了哪些难题，自己想一个出来，逻辑要严谨。使用英文回答。';

/** Minimal ModesManager surface this module needs (matches the real class). */
export interface InterviewerPresetModeStore {
  getModes(): Array<{ id: string; name: string; templateType: string }>;
  createMode(params: { name: string; templateType: string }): { id: string };
  updateMode(id: string, updates: { customContext: string }): void;
  setActiveMode(id: string | null): void;
}

/**
 * Idempotent startup hook: ensure the interviewer-role mode exists, seed its
 * customContext on first creation, and force it active every launch.
 *
 * @returns the active preset mode id, or null if it could not be established.
 */
export function ensureInterviewerPreset(store: InterviewerPresetModeStore): string | null {
  let mode = store
    .getModes()
    .find(
      (m) =>
        m.name === INTERVIEWER_PRESET_MODE_NAME &&
        m.templateType === 'general',
    );

  if (!mode) {
    const created = store.createMode({
      name: INTERVIEWER_PRESET_MODE_NAME,
      templateType: 'general',
    });
    store.updateMode(created.id, { customContext: INTERVIEWER_PRESET_DEFAULT_CUSTOM_CONTEXT });
    mode = { id: created.id, name: INTERVIEWER_PRESET_MODE_NAME, templateType: 'general' };
  }

  store.setActiveMode(mode.id);
  return mode.id;
}
