# 10. Switches without a release, and rooms counted once

**Status:** accepted, January 2027.

The PRD asks us to rehearse turning a feature off without losing active rooms (A14), and to decide
Gate 1 from finished live rooms over rooms where both people arrived.

**Switches.** The ledger object keeps the names of extras that are off, and the owner's desk changes them.
Hiding an extra in the app is not enough, because an old tab still offers it, so the server also refuses
to start a new heart or pair. It never refuses an existing one. If the switches cannot be read, everything
stays on. The live and one-phone booths have no switch: turning those off is a rollback.

They share the ledger object because Cloudflare refuses to roll back past a release that adds a class.

**Counts.** Each phone used to report its own steps, and most people were asked about counting only after
saving. One room could count twice, and nobody who gave up was counted, so completion would have looked
close to perfect. Now a phone whose owner agreed tells the room, and the room counts a step once, only if
it has happened, and only if the step before it was counted. A room joins the numbers when both people
arrive or not at all.

**What this leaves out.** Rooms where nobody agreed are missing. The rates are a sample of people who
say yes, and the desk says so. One-phone sessions are still counted per visit and are not used for a gate.
