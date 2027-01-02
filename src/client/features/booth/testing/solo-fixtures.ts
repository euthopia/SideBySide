import type { SoloSession, SoloSnapshot } from "../../../booth/contracts.ts";
import { Store } from "../../../booth/observable.ts";
import { aPhoto } from "./live-fixtures.ts";

export const fourPhotos = (): Blob[] => [1, 2, 3, 4].map((number) => aPhoto(`photo ${number}`));

export interface FakeSoloSession extends SoloSession {
  /** The names of the actions the screens asked for, in order. */
  readonly asked: readonly string[];
  show(change: Partial<SoloSnapshot>): void;
}

/** A session that remembers what it was asked and shows whatever the test tells it to. */
export function aSoloSession(change: Partial<SoloSnapshot> = {}): FakeSoloSession {
  const store = new Store<SoloSnapshot>({
    phase: "framing",
    countdown: 3,
    mood: "sweet",
    dares: null,
    group: false,
    prompts: ["tiny-wave", "eyes-closed", "chin-on-palm", "blow-a-kiss"],
    photos: [null, null, null, null],
    shot: null,
    check: null,
    pace: "step",
    shape: "landscape",
    challenger: null,
    look: {
      frame: "ivory-classic",
      film: "original",
      strength: "full",
      showDate: true,
      city: null,
    },
    captureFailed: false,
    ...change,
  });
  const asked: string[] = [];
  const ask = (name: string) => () => void asked.push(name);
  return {
    get: store.get,
    subscribe: store.subscribe,
    asked,
    show: (next) => store.update((current) => ({ ...current, ...next })),
    useCamera: () => undefined,
    setCountdown: ask("setCountdown"),
    setMood: ask("setMood"),
    setShots: ask("setShots"),
    setGroup: ask("setGroup"),
    setShape: ask("setShape"),
    skipPrompt: ask("skipPrompt"),
    addPhotos: async () => void asked.push("addPhotos"),
    start: ask("start"),
    keep: ask("keep"),
    pause: ask("pause"),
    retake: ask("retake"),
    judgeRetake: ask("judgeRetake"),
    continueToDecorate: ask("continueToDecorate"),
    backToReview: ask("backToReview"),
    setLook: ask("setLook"),
    finish: ask("finish"),
    editAgain: ask("editAgain"),
    startOver: ask("startOver"),
    dispose: () => undefined,
  };
}
