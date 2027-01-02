# 12. Films are numbers, and a style is an address

**Status:** accepted, January 2027.

**Decision.** A film is data: three tone curves, how much colour it keeps, grain, glow and darker corners
(`src/client/strip/films.ts`). One function develops every pixel, so the chooser, the strip, the GIF and the
video cannot disagree, and both phones print the same strip from the same halves. A new film is a name and
a few numbers, with no image files and no download.

**Skin.** Tests develop averages from deep to fair skin through every film and fail if any is bleached,
darkened or put out of order. Films may colour a picture. They may not change whose skin it is.

**Light.** Before any film but Original, each room's average light moves half way towards the other's, and
never by more than 1.3 times. Going all the way would make a sunny room and a dark one both grey. Original
leaves the rooms alone, so strips made before films look as they always did. (Its grain has been finer since prints became
sharper, see ADR 19.)

**Sharing a style.** The link is `/style/<film>/<frame>` and holds nothing else. It cannot identify a booth, a
photo or a person, so it needs nobody's agreement, unlike sharing the strip itself.

**Order of release.** The server learned the `set-film` command one release before any screen sent it,
because a room closes the connection of a phone that says something it does not understand.
