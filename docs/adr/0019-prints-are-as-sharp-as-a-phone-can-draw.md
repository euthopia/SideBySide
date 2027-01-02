# Prints are as sharp as a phone can draw

A saved strip was 1080 dots wide, so each photo on it had kept two fifths of what the camera took. On
paper, or zoomed in on, that looked soft. Prints are now drawn at twice that width or more, and nothing
between the camera and the file makes a photo smaller than it has to be.

Two things decide how far that can go. iPhones refuse a canvas of more than about 16 million dots, so
`strip/scale.ts` works every print out from that. And they keep a canvas in memory until they get round
to collecting it, so whoever finishes with one gives it back with `release`.

## Consequences

- While somebody is choosing a paper the strip is a draft at a quarter of the dots. What they keep is
  drawn again, so the Save button waits for it.
- A strip given at a party can be larger than one row of storage. The party keeps it in pieces.
  Rolling back to 0.30 would return only the first piece of those. Nothing is lost, and rolling forward
  again returns them whole.
- Whatever has a limit on the way is made to fit it on the phone, by as little as it takes
  (`jpegWithin`), so a sharp photo is never simply refused.
- No page holds every full strip of a party. The wall keeps small copies, the book keeps what a page can
  show, and a zip lets go of each as it goes in.
- A camera that gives less than this is the limit. Nothing is sharpened or invented to hide that.
