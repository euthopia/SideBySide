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
  A full party holds a few hundred megabytes, and never more than about 1 GB, and is erased in one step, so there is nothing to keep in agreement.
- The server counts phones and strips, because that is all it can see.
