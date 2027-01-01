import { useEffect } from "react";

/** Reads each new line aloud with the phone's own voice, for people too far away to see the screen. */
export function useSpokenCue(enabled: boolean, line: string | null): void {
  const speech = enabled && "speechSynthesis" in window ? window.speechSynthesis : null;

  useEffect(() => {
    if (!speech) return;
    // iPhones stay silent until a voice has been used during a tap.
    const wake = () => speech.speak(new SpeechSynthesisUtterance(""));
    window.addEventListener("pointerdown", wake, { once: true });
    return () => {
      window.removeEventListener("pointerdown", wake);
      speech.cancel();
    };
  }, [speech]);

  useEffect(() => {
    if (!speech || !line) return;
    // A number that is still being read would arrive late for the next one.
    speech.cancel();
    const utterance = new SpeechSynthesisUtterance(line);
    utterance.lang = "en";
    utterance.rate = 1.15;
    speech.speak(utterance);
  }, [speech, line]);
}
