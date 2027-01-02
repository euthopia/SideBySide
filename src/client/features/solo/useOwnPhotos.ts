import { useCallback, useState } from "react";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { slotsLeft } from "./solo-view.ts";

export interface OwnPhotos {
  readonly busy: boolean;
  /** Anything worth knowing about the last ones, until the photos change. */
  readonly notice: string | null;
  /** Into the places that are still empty, or against the photo in one place. */
  readonly add: (files: readonly File[], slot?: number) => void;
}

interface Notice {
  readonly text: string;
  readonly about: SoloSnapshot["photos"];
}

const UNREADABLE = "We couldn’t open that file as a picture. Try another one.";

/** Pictures somebody already has, on their way into the strip. */
export function useOwnPhotos(session: SoloSession, photos: SoloSnapshot["photos"]): OwnPhotos {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const add = useCallback(
    async (files: readonly File[], slot?: number) => {
      const most = slot === undefined ? slotsLeft(session.get()) : 1;
      const say = (text: string) => setNotice({ text, about: session.get().photos });
      setBusy(true);
      setNotice(null);
      try {
        await session.addPhotos(files.slice(0, most), slot);
        if (files.length > most) say(`There was room for ${most}, so we used the first ${most}.`);
      } catch {
        say(UNREADABLE);
      } finally {
        setBusy(false);
      }
    },
    [session],
  );
  return { busy, notice: notice?.about === photos ? notice.text : null, add };
}
