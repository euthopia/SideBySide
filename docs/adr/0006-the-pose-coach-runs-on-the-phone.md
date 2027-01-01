# 6. The pose coach runs on the phone, and each phone watches only its own camera

The coach turns a person's position into one short instruction. It uses Google's BlazePose model,
served from our own site and run in the browser.

- **Each phone aims for a fixed mark.** Both marks share one height and one head size, mirrored across
  the seam. Two people who each find their mark therefore match each other, and no measurement of
  either person has to be exchanged.
- **Nothing is kept, and nobody is rated.** A reading is turned into advice and dropped. There is no
  score and no comment on looks.
- **Off until asked for.** It is an 8 MB download, and it is someone's face.
- **Quiet during the countdown.** Reading a frame shares a thread with the shutter timer.

## Why the older package

We use `@mediapipe/pose`. Its replacement, `@mediapipe/tasks-vision`, reports usage to Google from the
browser. That would break the promise on our privacy page. The older package makes no such requests,
and `tests/e2e/coach.spec.ts` fails if that changes. It gets no more updates, so `body-reader.ts` is the
only file that knows about it.

The Content Security Policy gains `'wasm-unsafe-eval'`, which allows WebAssembly and not `eval`.
