import type { FilmId, FilmStrength } from "@shared/booth/vocabulary.ts";
import type { StripRow } from "../../../booth/contracts.ts";
import { FilmPicker } from "./FilmPicker.tsx";
import { StrengthPicker } from "./StrengthPicker.tsx";

interface FilmSectionProps {
  readonly look: { readonly film: FilmId; readonly strength: FilmStrength };
  readonly sample: StripRow;
  readonly onFilm: (film: FilmId) => void;
  readonly onStrength: (strength: FilmStrength) => void;
}

/** A film, and how much of it once there is one. */
export function FilmSection({ look, sample, onFilm, onStrength }: FilmSectionProps) {
  return (
    <>
      <FilmPicker value={look.film} sample={sample} onChange={onFilm} />
      {look.film !== "original" && <StrengthPicker value={look.strength} onChange={onStrength} />}
    </>
  );
}
