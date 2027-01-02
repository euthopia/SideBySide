import { Aperture, CalendarHeart, Film } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Wordmark } from "../art/index.ts";
import { useIsOn } from "../switches/index.ts";
import styles from "./PlacesBar.module.css";

const PLACES = [
  { to: "/", name: "Booth", icon: Aperture, holds: (path: string) => path === "/" },
  {
    to: "/days",
    name: "Day by Day",
    icon: CalendarHeart,
    holds: (path: string) => path.startsWith("/days"),
  },
  {
    to: "/studio",
    name: "Studio",
    icon: Film,
    holds: (path: string) =>
      ["/studio", "/style", "/wardrobe"].some((place) => path.startsWith(place)),
  },
] as const;

interface PlacesBarProps {
  /** Over a photo, the bar has no ground of its own. */
  readonly over?: "page" | "photo";
}

/**
 * The three places in the app. On a phone they are under the thumb. Anywhere wider they sit at the top,
 * next to the name.
 */
export function PlacesBar({ over = "page" }: PlacesBarProps) {
  const [path] = useLocation();
  const hasDays = useIsOn("days");
  const places = PLACES.filter(({ to }) => to !== "/days" || hasDays || path.startsWith("/days"));
  return (
    <>
      <header
        className={styles.top}
        data-over={over}
        data-theme={over === "photo" ? "booth" : undefined}
      >
        <Link href="/" className={styles.name} aria-label="Side by Side, go to the start">
          <Wordmark />
        </Link>
        <Link href="/code" className={styles.code}>
          Have a code?
        </Link>
      </header>
      <nav
        className={styles.places}
        data-over={over}
        data-theme={over === "photo" ? "booth" : undefined}
        aria-label="Main"
      >
        {places.map(({ to, name, icon: Icon, holds }) => (
          <Link key={to} href={to} aria-current={holds(path) ? "page" : undefined}>
            <Icon size={22} strokeWidth={1.5} aria-hidden />
            {name}
          </Link>
        ))}
      </nav>
    </>
  );
}
