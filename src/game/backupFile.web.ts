// Webudgave til test i browseren: download som fil og vælg fil med <input type="file">.

export async function shareBackupFile(fileName: string, json: string): Promise<void> {
  // På iPhone/iPad: dele-menuen, så filen kan gemmes i Filer eller sendes. Ellers almindelig download.
  const file = new File([json], fileName, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  // Safari skal nå at hente filen, før adressen frigives.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function pickBackupFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) resolve(null);
      else file.text().then(resolve, () => resolve(null));
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}
