/** localStorage throws in private windows, when full and when blocked. None of that may stop a session. */
const onlyInThisPage = new Map<string, string>();

export const deviceStorage = {
  read(key: string): string | null {
    const unsaved = onlyInThisPage.get(key);
    if (unsaved !== undefined) return unsaved;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
      onlyInThisPage.delete(key);
    } catch {
      // The value simply does not outlive this page.
      onlyInThisPage.set(key, value);
    }
  },
  remove(key: string): void {
    onlyInThisPage.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      // Nothing was stored.
    }
  },
};
