import { useState } from "react";

export interface OwnPhotos {
  readonly busy: boolean;
  /** Anything worth knowing about the last ones, until the photos change. */
  readonly notice: string | null;
  /** Into the places that are still empty, or against the photo in one place. */
  readonly add: (files: readonly File[], slot?: number) => void;
}

interface OwnPhotosOptions {
  /** Takes the files in, and says anything worth knowing. It throws when one isn’t a picture. */
  readonly putIn: (files: readonly File[], slot?: number) => Promise<string | null>;
  /** What the strip holds right now. A new object whenever that changes. */
  readonly held: () => unknown;
}

const UNREADABLE = "We couldn’t open that file as a picture. Try another one.";

/** Pictures somebody already has, on their way into a strip. */
export function useOwnPhotos({ putIn, held }: OwnPhotosOptions): OwnPhotos {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; about: unknown } | null>(null);
  const add = async (files: readonly File[], slot?: number) => {
    setBusy(true);
    setNotice(null);
    const text = await putIn(files, slot).catch(() => UNREADABLE);
    if (text) setNotice({ text, about: held() });
    setBusy(false);
  };
  return { busy, notice: notice && notice.about === held() ? notice.text : null, add };
}
