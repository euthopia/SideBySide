import { Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import {
  type Character,
  LOOK_IDS,
  LOOK_STYLES,
  LOOKS,
  type LookId,
  type LookStyle,
  linkToWardrobe,
  Mascot,
  useWardrobe,
  wardrobe,
  wardrobeFrom,
} from "../../mascots/index.ts";
import { Button, CopyButton, ScreenTitle } from "../../ui/index.ts";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import { Wallpapers } from "./Wallpapers.tsx";
import styles from "./WardrobeScreen.module.css";

const NAMES: Readonly<Record<Character, string>> = { pip: "Pip", fig: "Fig" };
const WHO = ["pip", "fig"] as const;
const FILTERS = (["All", ...LOOK_STYLES] as const).map((value) => ({ value, label: value }));

/** Somewhere to dress the two of them. Looks are earned by finishing pictures, and stay earned. */
export default function WardrobeScreen() {
  const { pictures, earned, wearing } = useWardrobe();
  const [who, setWho] = useState<Character>("pip");
  const [filter, setFilter] = useState<LookStyle | "All">("All");
  const [showingWallpapers, setShowingWallpapers] = useState(false);
  const broughtBack = useBroughtBack();
  const shown = LOOK_IDS.filter((id) => filter === "All" || LOOKS[id].style === filter);
  const next = LOOK_IDS.find((id) => !earned.includes(id));

  return (
    <div className={styles.page}>
      <PlacesBar />
      <main className={styles.main}>
        <section className={styles.boutique} aria-label="Pip and Fig, as they’re dressed now">
          <div className={styles.pair}>
            {WHO.map((value) => (
              <button
                key={value}
                type="button"
                className={styles.model}
                aria-pressed={who === value}
                aria-label={`${NAMES[value]}, in the ${LOOKS[wearing[value]].name.toLowerCase()}`}
                onClick={() => setWho(value)}
              >
                <Mascot who={value} />
                <span>{NAMES[value]}</span>
              </button>
            ))}
          </div>
          <Button variant="secondary" onClick={() => setShowingWallpapers(true)}>
            Get matching wallpapers
          </Button>
        </section>
        <div className={styles.rails}>
          <div>
            <ScreenTitle title="The wardrobe" className={styles.title} />
            <p className={styles.soft}>{progressText(pictures, next)}</p>
            {broughtBack && <p role="status">Welcome back. Everything you’d earned is here.</p>}
          </div>
          <ChoiceRow
            legend="Kind of look"
            legendHidden
            options={FILTERS}
            value={filter}
            onChange={setFilter}
          />
          <ul className={styles.looks}>
            {shown.map((id) => (
              <li key={id}>
                <Look
                  id={id}
                  who={who}
                  isEarned={earned.includes(id)}
                  isWorn={wearing[who] === id}
                />
              </li>
            ))}
          </ul>
          <div className={styles.backup}>
            <p className={styles.soft}>
              Kept in this browser, and lost if you clear its data. Save this link somewhere safe,
              and it brings everything back, here or on another phone.
            </p>
            <CopyButton
              text={linkToWardrobe({ pictures, earned, wearing })}
              label="Copy my wardrobe link"
            />
          </div>
        </div>
      </main>
      <Wallpapers
        wearing={wearing}
        open={showingWallpapers}
        onClose={() => setShowingWallpapers(false)}
      />
    </div>
  );
}

/** Opens a wardrobe link, once, and takes it out of the address. */
function useBroughtBack(): boolean {
  const [packed] = useState(() => wardrobeFrom(window.location.hash));
  useEffect(() => {
    if (!packed) return;
    wardrobe.bringBack(packed);
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, [packed]);
  return packed !== null;
}

function progressText(pictures: number, next: LookId | undefined): string {
  if (!next) return "You’ve earned every look.";
  const missing = LOOKS[next].after - pictures;
  return `Finish ${missing === 1 ? "one more picture" : `${missing} more pictures`}, with anyone or on your own, for the ${LOOKS[next].name.toLowerCase()}.`;
}

const picturesText = (count: number): string => (count === 1 ? "1 picture" : `${count} pictures`);

interface LookProps {
  readonly id: LookId;
  readonly who: Character;
  readonly isEarned: boolean;
  readonly isWorn: boolean;
}

function Look({ id, who, isEarned, isWorn }: LookProps) {
  const { name, after } = LOOKS[id];
  return (
    <button
      type="button"
      className={styles.look}
      aria-pressed={isWorn}
      aria-label={isEarned ? name : `${name}, after ${picturesText(after)}`}
      disabled={!isEarned}
      onClick={() => wardrobe.wear(who, id)}
    >
      <Mascot who={who} look={id} className={styles.doll} />
      <span className={styles.name}>{name}</span>
      {!isEarned && (
        <span className={styles.after}>
          <Lock size={12} strokeWidth={2} aria-hidden />
          {picturesText(after)}
        </span>
      )}
    </button>
  );
}
