# 0018: three.js on the profile page

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

The landing page shows depth with CSS only. The profile page was flat. It should show
real objects: a pass on a strap, a lock, a laptop. CSS cannot draw these well.

## Decision

- **`three` draws the objects and `gsap` moves them.** `three` has the MIT license, `gsap`
  has its own license that costs nothing for a website like this.
- **Both are loaded only on the profile page**, after the page itself. Together they are
  about 190 kB. The landing page and all other pages stay as fast as before.
- **One renderer draws all four pictures** and copies them into normal canvases, because
  browsers allow only a few WebGL contexts at the same time.
- **A picture is drawn only when something in it moves** and only while it is on the
  screen. A still page uses no graphics power.
- **The objects are made in code.** There are no model files to download, and the colours
  come from `tokens.css`, so dark mode works by itself.

## Consequences

- The pictures are decoration. Screen readers skip them, and every button and field is
  normal HTML.
- Without WebGL a simple icon stands in place of each picture and the forms work.
- People who ask their system for less motion see still pictures.
- `three` changes often. The version is fixed in `package.json` and `@types/three` must
  have the same number.
