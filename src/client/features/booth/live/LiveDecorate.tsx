import { findCity } from "@shared/booth/cities.ts";
import { type FilmStrength, partnerOf } from "@shared/booth/vocabulary.ts";
import { useMemo } from "react";
import type { LiveSession, StripRow } from "../../../booth/contracts.ts";
import { filmDetails, frameDetails } from "../../../strip/index.ts";
import { useIsOn } from "../../../switches/index.ts";
import type { Rendered } from "../hooks/useRendered.ts";
import { CityField } from "../stages/CityField.tsx";
import { DecorateStage } from "../stages/DecorateStage.tsx";
import { FilmSection } from "../stages/FilmSection.tsx";
import { FramePicker } from "../stages/FramePicker.tsx";
import { SwitchRow } from "../stages/SwitchRow.tsx";
import { Approval } from "./Approval.tsx";
import styles from "./live.module.css";
import { partnerName, type SeatedRoom } from "./room-view.ts";

const HOW_MUCH: Readonly<Record<FilmStrength, string>> = {
  light: ", just a little",
  medium: ", not all the way",
  full: "",
};

interface LiveDecorateProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
  readonly strip: Rendered;
  readonly reconnecting: boolean;
}

/** The host picks the frame; each person decides only about their own city. */
export function LiveDecorate({ seated, session, strip, reconnecting }: LiveDecorateProps) {
  const { room, seat } = seated;
  const { look } = room;
  const isHost = seat === "host";
  const name = partnerName(seated);
  const partnerCity = look.cities[partnerOf(seat)];
  const frame = frameDetails[look.frame];
  const film = filmDetails(look.film);
  const hasFilms = useIsOn("films");
  const sample = useFirstPhoto(seated);

  return (
    <DecorateStage
      title={isHost ? "Choose a frame" : `${name} is choosing the frame`}
      strip={strip}
      stripAlt={`Your strip in the ${frame.name} frame`}
      offline={reconnecting}
      onBack={() => session.send({ type: "back-to-review" })}
      sections={[
        {
          name: "Paper",
          content: isHost ? (
            <FramePicker
              value={look.frame}
              onChange={(next) => session.send({ type: "set-frame", frame: next })}
            />
          ) : (
            <div aria-live="polite">
              <h2 className={styles.title}>{frame.name}</h2>
              <p>{frame.description}.</p>
              {look.film !== "original" && (
                <p>
                  On {film.name} film{HOW_MUCH[look.strength]}. {film.character}.
                </p>
              )}
            </div>
          ),
        },
        ...(isHost && hasFilms && sample
          ? [
              {
                name: "Film",
                content: (
                  <FilmSection
                    look={look}
                    sample={sample}
                    onFilm={(next) => session.send({ type: "set-film", film: next })}
                    onStrength={(strength) => session.send({ type: "set-strength", strength })}
                  />
                ),
              },
            ]
          : []),
        {
          name: "Details",
          content: (
            <>
              <CityField
                label="Your city"
                hint="Optional. Printed at the bottom of the strip."
                value={look.cities[seat]}
                onChange={(city) => session.send({ type: "set-city", city })}
              />
              <p className={styles.soft}>
                {partnerCity
                  ? `${name} added ${findCity(partnerCity)?.name ?? "a city"}.`
                  : `${name} can add a city too.`}
              </p>
              {isHost && (
                <div>
                  <SwitchRow
                    label="Show the date"
                    checked={look.showDate}
                    onChange={(shown) => session.send({ type: "set-date", shown })}
                  />
                  <SwitchRow
                    label="Stamp it “Our first strip”"
                    checked={look.firstStrip}
                    onChange={(shown) => session.send({ type: "set-first-strip", shown })}
                  />
                </div>
              )}
            </>
          ),
        },
      ]}
      action={<Approval seated={seated} session={session} />}
    />
  );
}

/** The same object until the photo itself changes, so the contact sheet is developed once. */
function useFirstPhoto({ room, stills }: SeatedRoom): StripRow | null {
  const take = room.slots[0]?.kept;
  const halves = take && stills.get(take.id);
  const left = halves?.host;
  const right = halves?.guest;
  return useMemo(() => (left && right ? { kind: "split", left, right } : null), [left, right]);
}
