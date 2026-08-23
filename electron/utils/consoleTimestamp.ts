/**
 * Prefix app-owned console output with an ISO-8601 timestamp.
 *
 * Each Electron context (main, preload, renderer, or worker) has its own
 * console, so installation is intentionally local and idempotent per context.
 */

const INSTALL_MARKER = '__nativelyConsoleTimestampInstalled';

type ConsoleMethod = (...args: any[]) => void;

type TimestampedGlobal = typeof globalThis & {
  [INSTALL_MARKER]?: boolean;
};

export function formatConsoleTimestamp(date: Date): string {
  return `[${date.toISOString()}]`;
}

export function installConsoleTimestamps(): void {
  const runtime = globalThis as TimestampedGlobal;
  if (runtime[INSTALL_MARKER]) return;
  runtime[INSTALL_MARKER] = true;

  const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;
  for (const method of methods) {
    const original = console[method].bind(console) as ConsoleMethod;
    console[method] = ((...args: any[]) => {
      original(formatConsoleTimestamp(new Date()), ...args);
    }) as typeof console[typeof method];
  }
}
