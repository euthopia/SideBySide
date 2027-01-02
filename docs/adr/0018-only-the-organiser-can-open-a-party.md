# Only the organiser can open a party

A party is the first thing here that many people share, and its link ends up on a wall. A hundred
people may hold it, and some of them were never invited. So guests lock each contribution on their own
phone with the party's public key, and only the organiser's link carries what opens it. Holding the
guest pass, or the whole database, shows nobody a single photo.

We considered one shared key, as a heart has. It is simpler, and it would have made the rule "only the
organiser can look" a promise by the server instead of a fact.

## Consequences

- No shared gallery and no screen at the venue until contributors can agree to one separately.
- An organiser who loses both their link and their browser data has lost the party. Nobody can help.
- We can delete a reported photo, and can't look at it.
- There is no sign-in, so a phone is whatever says it is one. Somebody with the guest pass and a script
  could take every place. The organiser sees which strips came from one phone, and removing them
  frees its place.
- Strips live in the party's own storage and not in object storage, which ADR 1 expected for events.
  A party of 200 phones usually holds a few hundred megabytes and can never reach the 10 GB one object may
  hold. It is erased in one step, so there is nothing to keep in agreement.
- A strip may have a small copy beside it, with the same words and sealed the same way, so that looking at
  a whole wall doesn't fetch every strip as sharp as it was printed. It is sent after the strip and apart
  from it, so it can never be why giving one failed, and it goes whenever its strip does.
- Strips are kept until thirty days after the party. The organiser can move the day, and then that date
  moves too. Once a guest has given something it can only come sooner, because they gave it on the promise
  of when it is deleted.
- The server counts phones and strips, because that is all it can see.

## A big screen

The organiser can put strips on a television. That changes who sees them, and not who can open them: the
screen is the organiser's own page, with the organiser's own key.

- A guest says yes for each strip, with the words on it, and the answer is no until they do. It is sealed
  inside what they give, so the server never learns which ones are shown.
- To know the answer the page has to open a strip. It opens them newest first and stops at forty that may
  be shown, so a full party does not have to come down the hall's wifi.
- While the wifi is down the screen keeps what it has, including a strip taken back a moment ago.
- Taking one down is remembered on that device. Removing it from the party removes it everywhere.
