# 8. Hearts are sealed before they leave the phone

Finish My Heart needs the server to hold a photo for days, which live rooms never do. So the phone
encrypts each half with AES-GCM first. The key sits after the `#` in the link, which browsers do not
send, and the server stores bytes it cannot read.

- **One packet at a time.** The first half is deleted when the answer arrives, and the answer when the
  sender has saved it. Everything goes after seven days.
- **The answer carries both halves.** The sender can then finish on any device from their own link, and
  nothing depends on a browser keeping a photo for a week.
- **One person can accept.** Their phone chooses its key and stores it before claiming, so a lost
  response cannot lock them out. Opening a link, or previewing it in a chat, accepts nothing.
- **Consent to share travels inside the packet**, so the server does not learn it either.

This supersedes ADR 4 on deferring the feature.

## What we give up

We cannot look at a reported photo, only delete it. If someone loses their link and their browser data,
nobody can recover the picture.
