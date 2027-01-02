# 15. Stickers go on a copy

The kit's hats and charms do not follow a face, and its own notes ask for clean photos by default and a new question before an edited picture is shared.

- Stickers are added after printing, to a copy, in `features/stickers`. The print, the GIF and the video never change.
- In a live booth the copy can be saved and not shared from the app. Both people agreed to one picture, and a different one would need a new question. That question needs the server, so it waits until people ask for it.
- On one phone the same question as always comes up again before the copy is shared.
- Places and sizes are fractions of the picture (`stickers/table.ts`), so one table serves every format, and the full-size copy matches the screen.
