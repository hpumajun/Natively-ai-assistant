// electron/services/resolveCompanySearchProvider.ts
// Meeting Lite disables premium company research and hosted search providers.
// Keep the exported contract as a nullable object so existing callers compile.
export type SearchProvider = {
  search: (...args: unknown[]) => Promise<unknown>;
};

export function resolveCompanySearchProvider(): SearchProvider | null {
  return null;
}
