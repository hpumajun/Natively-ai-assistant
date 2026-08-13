export type OverlayAuxWindowKind = 'pill' | 'resize-toggle';

/**
 * Auxiliary overlay windows follow the same click-through policy as the main
 * overlay. Mouse passthrough is intentionally controlled by shortcuts/settings
 * rather than a floating on-screen escape button.
 */
export function shouldIgnoreOverlayAuxWindow(
  kind: OverlayAuxWindowKind,
  passthrough: boolean,
): boolean {
  return passthrough;
}
