/**
 * Handing finished pictures to the person. The browser never says whether a file was really kept
 * or posted, so the results only describe what was attempted.
 */
export type SaveAttempt =
  /** The system menu opened, where "Save Image" puts the picture in Photos. */
  "menu" | "download" | "cancelled" | "failed";

export async function saveFiles(files: readonly File[]): Promise<SaveAttempt> {
  if (!prefersSystemMenu(files)) {
    for (const file of files) download(file);
    return "download";
  }
  const shared = await shareFiles(files);
  return shared === "opened" ? "menu" : shared;
}

export type ShareAttempt = "opened" | "cancelled" | "failed";

export async function shareFiles(files: readonly File[], caption = ""): Promise<ShareAttempt> {
  try {
    await navigator.share({ files: [...files], ...(caption.trim() && { text: caption.trim() }) });
    return "opened";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "failed";
  }
}

export const canShareFiles = (files: readonly File[]): boolean =>
  typeof navigator.canShare === "function" && navigator.canShare({ files: [...files] });

/** Downloads on iPhones and iPads land in Files. Their menu is the only way into Photos. */
const prefersSystemMenu = (files: readonly File[]): boolean =>
  isAppleTouch() && canShareFiles(files);

const isAppleTouch = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  // The browser reads the file after the click returns, so the address must outlive this call.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
