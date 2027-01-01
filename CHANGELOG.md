# Changelog

Every release that reaches production, newest first. The version matches `package.json` and the Git tag.

## 0.4.1 (2027-01-02)

### Changed

- The home page appears sooner, and booths load in the background so they open on the first tap. Phones set to save data skip this.
- Returning visitors download much less after each release.
- The checks now fail if the first visit grows past 100 KB of code and styles.

## 0.4.0 (2027-01-01)

### Added

- Touch-up, in two strengths. It softens skin while eyes, lips and hair stay sharp, and it is the same in the preview, on your partner’s screen and in print. Face shape and skin colour are never changed. It is off until you tap it.

## 0.3.0 (2027-01-01)

### Added

- The pose coach. Tap “Coach me” and the booth says how to line up: closer, higher, nearer the line, where to put your hand. The outline joins up when you are in place. It runs on your phone and sends nothing.

### Fixed

- A deploy started by hand now reports its commit instead of the branch name.

## 0.2.0 (2027-01-01)

### Added

- Three environments: SIT, UAT and production, each with its own address, rooms and data.
- Every site says which release it runs, at `/api/health` and, on SIT and UAT, in the corner.
- A release that fails its checks after deploying is replaced by the previous one without anyone stepping in.

## 0.1.0 (2027-01-01)

### Added

- The live booth: invite someone by link, QR or code, line up across a seam and take four photos on one countdown.
- The one-phone booth, where nothing is uploaded.
- Strips in six frames, a print sheet and a four-photo GIF.
