/** Gemmer `value` som JSON. Returnerer false ved fejl, så appen kan advare brugeren. */
export async function saveJson(
  storage: { setItem: (key: string, value: string) => Promise<void> },
  key: string,
  value: unknown,
): Promise<boolean> {
  try {
    await storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn(`Kunne ikke gemme ${key}`, e);
    return false;
  }
}
