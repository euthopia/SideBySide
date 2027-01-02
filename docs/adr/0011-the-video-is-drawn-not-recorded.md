# 11. The video is drawn frame by frame, on the phone

**Status:** accepted, January 2027.

The PRD's creative catalogue asks for an eight-second vertical film of two rooms becoming one strip, made
from approved media, agreed separately, and with an end card that never exposes a room.

**Decision.** The phone draws 240 frames on a canvas from the photos both people already approved, encodes
them with WebCodecs as H.264, and writes an MP4 with Mediabunny (MPL-2.0, used unmodified, loaded only when
someone asks for a video).

**Why not record the canvas.** `MediaRecorder` films in real time, so a slow phone drops frames, a
hidden tab stops, and some browsers only write WebM, which Instagram refuses. Drawing each frame takes as
long as it needs and always gives the same film.

**Why not on a server.** The PRD rules out server rendering, and our promise is that strips never reach us.

**What follows.** The film uses stills only, so it needs no new permission to record motion. It is its own
kind of sharing, which shipped on the server one release earlier so that a rollback never meets a room it
does not understand. Browsers that cannot encode H.264 at this size are not offered a video. Flashes come
less than twice a second, inside the WCAG limit of three.
