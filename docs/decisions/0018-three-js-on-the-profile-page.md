# 0018: three.js on the profile page

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

The profile page was flat. It should show real objects: a pass on a strap, a lock, a
laptop. CSS cannot draw these well. The 3D hall on the landing page already uses `three`
and `gsap`.

## Decision

- **`three` draws the objects and `gsap` moves them**, the same versions as in the hall.
  `three` has the MIT license, `gsap` has its own license that costs nothing for a
  website like this.
- **The 3D part is loaded after the page itself**, about 190 kB. Pages without 3D do not
  load it.
- **One renderer draws all four pictures** and copies them into normal canvases, because
  browsers allow only a few WebGL contexts at the same time.
- **A picture is drawn only when something in it moves** and only while it is on the
  screen. A still page uses no graphics power.
- **The objects are made in code.** There are no model files to download, and the colours
  come from `tokens.css`, so dark mode works by itself.

## Consequences

- The pictures are decoration. Screen readers skip them, and every button and field is
  normal HTML.
- Without WebGL, on a device without a graphics card and in data saver mode a simple icon
  stands in place of each picture and the forms work. `src/lib/can-draw-3d.ts` decides
  this for the hall and the profile page.
- People who ask their system for less motion see still pictures.
- `three` changes often. The version is fixed in `package.json` and `@types/three` must
  have the same number.
