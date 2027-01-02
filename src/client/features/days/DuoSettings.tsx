import type { Day } from "@shared/days/calendar.ts";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { useSubmission } from "../../app/hooks/index.ts";
import { CarryOnByPhone } from "../../app/phone-handoff/index.ts";
import { dailyReminder, endDuo } from "../../days/index.ts";
import { type Access, linkTo } from "../../sealed/index.ts";
import { Button, Dialog, IconButton, InlineNotice, TextField } from "../../ui/index.ts";
import { download } from "../booth/deliver-files.ts";
import { ReportLink } from "../booth/live/ReportLink.tsx";
import styles from "./days.module.css";

interface DuoSettingsProps {
  readonly access: Access;
  readonly partnerName: string | null;
  readonly today: Day;
}

/** Everything that is not today, one press away: a reminder, a way back in, and a way out. */
export function DuoSettings(props: DuoSettingsProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton
        label="Settings"
        icon={<SlidersHorizontal size={22} strokeWidth={1.5} aria-hidden />}
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} title="Settings" onClose={() => setOpen(false)}>
        <div className={styles.settings}>
          <Reminder {...props} />
          <CarryOnByPhone
            url={linkTo("days", props.access)}
            label="Open my side on another phone"
            variant="secondary"
          />
          <End {...props} />
          <ReportLink inviteKey={`days:${props.access.id}`} />
        </div>
      </Dialog>
    </>
  );
}

function Reminder({ access, partnerName, today }: DuoSettingsProps) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("20:00");
  const add = () => {
    download(
      dailyReminder({
        id: access.id,
        firstDay: today,
        time,
        title: partnerName ? `Day by Day with ${partnerName}` : "Day by Day",
        url: `${window.location.origin}/days/${access.id}`,
      }),
    );
    setOpen(false);
  };
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Remind me every day
      </Button>
      <Dialog
        open={open}
        title="When’s a good time?"
        onClose={() => setOpen(false)}
        actions={
          <Button disabled={!time} onClick={add}>
            Add to my calendar
          </Button>
        }
      >
        <p>
          This makes an entry for your phone’s own calendar. Open it there, and delete it any time.
        </p>
        <TextField
          label="Every day at"
          type="time"
          value={time}
          onChange={(event) => setTime(event.currentTarget.value)}
        />
      </Dialog>
    </>
  );
}

function End({ access, partnerName }: DuoSettingsProps) {
  const [, navigate] = useLocation();
  const [asking, setAsking] = useState(false);
  const { busy, problem, submit } = useSubmission();
  const end = () =>
    void submit(async () => {
      await endDuo(access);
      navigate("/");
    });
  return (
    <>
      <Button variant="quiet" onClick={() => setAsking(true)}>
        End Day by Day
      </Button>
      <Dialog
        open={asking}
        title="End it for both of you?"
        onClose={() => setAsking(false)}
        actions={
          <>
            <Button busy={busy} onClick={end}>
              End it
            </Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              Keep going
            </Button>
          </>
        }
      >
        <p>
          We delete every photo and the count now, for you and {partnerName ?? "anyone who joined"}.
          Pictures you’ve saved stay on your phones. This can’t be undone.
        </p>
        {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
      </Dialog>
    </>
  );
}
