import { FRAME_ASPECT, type SoloMood } from "@shared/booth/vocabulary.ts";
import type { Camera, DrawnDares, SoloSession, Style } from "../booth/contracts.ts";
import { Store } from "../booth/observable.ts";
import { ASLEEP_MS, fireAt, LARGEST_HEIGHT } from "../camera/index.ts";
import { createSoloState, reduceSolo, type SoloEvent, type SoloShot, withDares } from "./rules.ts";

const now = () => performance.now();
const context = () => ({ now: now(), random: Math.random });

interface SoloOptions {
  readonly style?: Style | undefined;
  readonly mood?: SoloMood | undefined;
  readonly prompts?: readonly string[];
  readonly dares?: DrawnDares | undefined;
}

/** The one-phone booth, with poses of its own choosing unless it is given some. Photos live only in memory and never leave the device. */
export function createSoloSession({ style, mood, prompts, dares }: SoloOptions = {}): SoloSession {
  const fresh = createSoloState(context(), style, mood);
  const given = prompts ? { ...fresh, prompts } : fresh;
  const store = new Store(dares ? withDares(given, dares) : given);
  let camera: Camera | null = null;
  let scheduled: SoloShot | null = null;
  let lookingUntil: number | null = null;
  let cancelLook = (): void => undefined;
  let cancelShutter = (): void => undefined;

  function dispatch(event: SoloEvent): void {
    store.update((state) => reduceSolo(state, event, context()));
    followShot(store.get().shot);
    followCheck(store.get().check?.until ?? null);
  }

  function followShot(shot: SoloShot | null): void {
    if (shot === scheduled) return;
    cancelShutter();
    scheduled = shot;
    if (shot) cancelShutter = fireAt(now, shot.fireAt, (lateness) => void expose(shot, lateness));
  }

  function followCheck(until: number | null): void {
    if (until === lookingUntil) return;
    cancelLook();
    lookingUntil = until;
    if (until === null) return;
    const timer = setTimeout(() => dispatch({ type: "keep" }), until - now());
    cancelLook = () => clearTimeout(timer);
  }

  async function expose(shot: SoloShot, lateness: number): Promise<void> {
    try {
      if (!camera || lateness > ASLEEP_MS) throw new Error("The shutter was missed");
      const photo = await camera.capture({ aspect: FRAME_ASPECT, height: LARGEST_HEIGHT });
      dispatch({ type: "captured", shot, photo });
    } catch {
      dispatch({ type: "capture-failed", shot });
    }
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    useCamera: (next) => {
      camera = next;
    },
    setCountdown: (seconds) => dispatch({ type: "set-countdown", seconds }),
    setMood: (mood) => dispatch({ type: "set-mood", mood }),
    setGroup: (group) => dispatch({ type: "set-group", group }),
    setShots: (shots) => dispatch({ type: "set-shots", shots }),
    skipPrompt: (slot) => dispatch({ type: "skip-prompt", slot }),
    start: (pace) => dispatch({ type: "start", pace }),
    keep: () => dispatch({ type: "keep" }),
    pause: () => dispatch({ type: "pause" }),
    retake: (slot) => dispatch({ type: "retake", slot }),
    judgeRetake: (accept) => dispatch({ type: "judge-retake", accept }),
    continueToDecorate: () => dispatch({ type: "continue-to-decorate" }),
    backToReview: () => dispatch({ type: "back-to-review" }),
    setLook: (change) => dispatch({ type: "set-look", change }),
    finish: () => dispatch({ type: "finish" }),
    editAgain: () => dispatch({ type: "edit-again" }),
    startOver: () => dispatch({ type: "start-over" }),
    dispose: () => dispatch({ type: "pause" }),
  };
}
