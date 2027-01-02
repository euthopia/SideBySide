import type { ReactNode } from "react";
import { Link } from "wouter";
import { AnalyticsConsent } from "../../app/analytics-consent/index.ts";
import { Screen } from "../../ui/index.ts";
import styles from "./PrivacyScreen.module.css";

export default function PrivacyScreen() {
  return (
    <Screen title="How your photos are handled" back="/">
      <p className={styles.promise}>Private by default. You decide together what gets shared.</p>

      <Topic title="Who can see you">
        <p>
          When you check your camera, the picture stays on your phone. Your guest or host sees you
          only after the host lets the guest in. A link or a code lets someone ask to join. It never
          lets them in by itself.
        </p>
      </Topic>

      <Topic title="Where the live picture goes">
        <p>
          It goes directly between your two phones when the connection allows it. When it doesn’t,
          it passes through a relay on the way. If video isn’t possible at all, small still pictures
          pass through our server instead. We don’t record or keep any of it. There is no sound.
        </p>
      </Topic>

      <Topic title="Where your photos go">
        <p>
          Your phone takes your half and your partner’s phone takes theirs. If a half has to pass
          through our server to reach the other phone, we delete it once it has been delivered, or
          after 24 hours at most. Each phone puts the strip together itself.
        </p>
        <p>
          With one phone, photos stay on your device unless you share them. Nothing is uploaded.
        </p>
      </Topic>

      <Topic title="If you take one pose in several places">
        <p>
          The photos and the names you give the places stay in this browser until you remove them or
          start another trip. They are never uploaded, and we don’t ask for your location.
        </p>
      </Topic>

      <Topic title="If you finish a heart in turns">
        <p>
          Your half is locked on your phone before it is sent. The key is inside the link, in a part
          that browsers never send to us, so we hold a photo we can’t open. The first person to
          accept the link can see it, and nobody after them. We delete it when it has been
          delivered, when either of you ends it, or after seven days at most. If you lose the link
          and clear your browser, nobody can get it back.
        </p>
      </Topic>

      <Topic title="If you do Day by Day">
        <p>
          Both names, every photo and the date of your next visit are locked on your phones, with a
          key we never receive. Neither of you can see the other’s half of a day until both are in.
          We keep the locked photos for 40 days so you can come back to them, and know only which
          days have a half. Your browser may keep the locked copies too, so the calendar opens
          quickly. If either of you ends it, we delete everything straight away. If neither of you
          adds a photo for 90 days, we do the same.
        </p>
      </Topic>

      <Topic title="If you’re at a party">
        <p>
          Your strip stays on your phone unless you choose to give the host a copy. Anything you
          give, with your name and your words, is locked on your phone first, and only the host’s
          own link can open it. Other guests see it only if you say yes to the big screen, which
          runs on the host’s own device. We can’t open it either way. We know how many strips and
          phones there are, and nothing else about them. You can take yours back from the same
          phone. We delete everything 30 days after the party, or as soon as the host ends it.
        </p>
      </Topic>

      <Topic title="If you ask for coaching">
        <p>
          The pose coach looks at your own camera to see where your head and hands are, so it can
          tell you how to line up. It doesn’t work out who you are, and it never rates how you look.
          It runs in your browser. Nothing it sees is sent or kept, and it is off until you turn it
          on.
        </p>
      </Topic>

      <Topic title="If you touch up your picture">
        <p>
          Touch-up softens skin texture and doesn’t change the shape of your face or the colour of
          your skin. It happens on your phone, to your own camera, before anyone sees it. Your
          partner sees the same picture you do, and so does the strip.
        </p>
      </Topic>

      <Topic title="Sharing">
        <p>
          The booth offers to share a strip only after you both agree, and either of you can change
          your mind before it is sent. We can’t take back a screenshot, or a copy that someone has
          already saved or passed on.
        </p>
      </Topic>

      <Topic title="What a booth remembers">
        <p>
          While a booth is open, our server keeps both first names, the invitation, the settings you
          chose, and a city if you added one. All of it is deleted after 24 hours. Your browser
          keeps a key to your place in the booth, so you can return after closing the page.
        </p>
      </Topic>

      <Topic title="What we don’t do">
        <ul>
          <li>Use your photos to train any model</li>
          <li>Ask for your location or read it from your device</li>
          <li>Ask for the microphone</li>
          <li>Show ads, or sell what we know about you</li>
        </ul>
      </Topic>

      <Topic title="Counting steps">
        <p>
          If you allow it, we count how many people reach a step such as “strip finished”. We store
          the name of the step and a daily total. There are no photos, names, cities or codes in it.
          A live booth also remembers which steps it has counted, until it is deleted.
        </p>
        <AnalyticsConsent revisable />
      </Topic>

      <Topic title="Our hosting provider">
        <p>
          Side by Side runs on Cloudflare. Like any website’s host, it handles your network address
          to deliver the page and to hold back abuse.
        </p>
      </Topic>

      <Topic title="Ask us to remove something">
        <p>
          <Link href="/report">Send a report</Link> and choose “I’m in a photo and want it removed”.
          You don’t need an account. We keep reports for 180 days, with your email only if you gave
          it.
        </p>
      </Topic>
    </Screen>
  );
}

function Topic({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className={styles.topic}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
