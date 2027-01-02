# 13. Where a paywall would go

**Status:** accepted, January 2027. Nothing is for sale yet.

The plan is to build and test everything free, and to charge for some of it last. We do not add unused
payment code now. We keep to rules that make it a small change later:

- **Everything that could be sold is a list of ids with data behind it.** Films are in
  `strip/films.ts`, papers in `strip/frame-details.ts`. Adding to a collection never means a new screen.
- **Choosing is separate from drawing.** Pickers decide what is offered and the renderer draws whatever
  it is given. A lock belongs in the picker, so a strip that is already made always prints.
- **The server already sees every choice that matters.** `set-film` and `set-frame` are commands a room
  accepts or refuses, so "has this pair bought it" is one more rule there, not trust in the app.
- **The app already asks the server what is on.** What somebody owns can arrive the same way as
  `/api/switches`, through one hook.
- **Saving, sharing agreements, leaving and deleting never depend on any of this.**

When it is time, an order belongs to a pair and not to a phone, as the PRD asks, which needs a way for two
people without accounts to prove they bought something. That is the real decision, and it is still open.
