import { useEffect, useState } from "react";
import { useSubmission } from "../../app/hooks/index.ts";
import { WIDEST_ON_PAGE } from "../../book/index.ts";
import type { Album, Contribution, OrganisersParty } from "../../party/index.ts";
import { thumbnail } from "../../strip/index.ts";
import { Button, InlineNotice, MeetingHeart, Screen, useBackButton } from "../../ui/index.ts";
import { BookDesk } from "./BookDesk.tsx";
import { counted } from "./counted.ts";

interface PartyBookProps {
  readonly party: OrganisersParty;
  readonly album: Album;
  readonly onLeave: () => void;
}

/** Opens every strip, and then there is a book to make of them. */
export function PartyBook({ party, album, onLeave }: PartyBookProps) {
  useBackButton(true, onLeave);
  // What the party had when the book was opened, so nothing moves while somebody is looking at it.
  const [ids] = useState(() => party.contributions.map(({ id }) => id));
  const [gifts, setGifts] = useState<readonly Contribution[] | null>(null);
  const [opened, setOpened] = useState(0);
  const { problem, submit } = useSubmission();

  const open = () =>
    void submit(async () => {
      setOpened(0);
      const kept: Contribution[] = [];
      for await (const gift of counted(album.inOrder(ids), setOpened)) {
        // Every page is drawn from these, so they are as large as a page can show and no larger.
        kept.push({ ...gift, strip: await thumbnail(gift.strip, WIDEST_ON_PAGE) });
      }
      setGifts(kept);
    });
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the page opens.
  useEffect(open, []);

  if (gifts && gifts.length > 0) {
    return (
      <BookDesk
        title={party.title}
        heldOn={party.heldOn}
        guests={party.contributors}
        gifts={gifts}
        onLeave={onLeave}
      />
    );
  }
  return (
    <Screen
      title="The guest book"
      back={onLeave}
      figure={<MeetingHeart />}
      actions={problem && <Button onClick={open}>Try again</Button>}
    >
      {problem ? (
        <InlineNotice tone="problem">{problem}</InlineNotice>
      ) : (
        <p>
          {gifts
            ? "There are no strips to put in it any more."
            : `Opening strip ${opened} of ${ids.length}`}
        </p>
      )}
    </Screen>
  );
}
