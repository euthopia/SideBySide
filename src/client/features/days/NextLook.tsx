import { Link } from "wouter";
import { LOOK_IDS, LOOKS, Mascot, useWardrobe } from "../../mascots/index.ts";
import styles from "./NextLook.module.css";

/** The next thing finishing days together brings, shown on the one who will wear it. */
export function NextLook() {
  const { pictures, earned } = useWardrobe();
  const next = LOOK_IDS.find((id) => !earned.includes(id));
  if (!next) return null;
  const { name, after } = LOOKS[next];
  const missing = after - pictures;
  return (
    <Link href="/wardrobe" className={styles.next}>
      <Mascot who="fig" look={next} className={styles.doll} />
      <span>
        <strong>Your next keepsake: {name.toLowerCase()}</strong>
        For Pip and Fig, after {missing === 1 ? "one more picture" : `${missing} more pictures`}
      </span>
    </Link>
  );
}
