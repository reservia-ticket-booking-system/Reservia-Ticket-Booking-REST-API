# 0019: One 3D studio for every page

Date: 2026-12-26 · Status: proposed, accepted when it is merged into `dev`

## Context

The landing page and the profile page had real 3D objects (ADR 0018), the other pages
still had flat icons. The home page of a customer showed three still event cards.

## Decision

- **The 3D code of the profile page moved to `src/components/picture/`** and draws the
  pictures of all pages. A page writes `<Picture name="bus" instead={…} />`. Every model
  is its own file and is loaded only when a page with it comes near the screen.
- **A picture moves a little all the time**, but only while it is on the screen. In the
  slideshow only the event in front moves, the others wait. That keeps a phone cool.
- **The slideshow uses `gsap` with `Draggable` and `InertiaPlugin`.** Both are part of the
  `gsap` package we already have.
- **The last section of the landing page has its own scene** in
  `src/components/landing/sea/`, because it fills the screen and follows the scrolling.
- **Forms, the seat map and paying stay calm.** Charts stay flat, a 3D chart would show
  wrong sizes.

## Consequences

- No new package.
- Without WebGL, without a graphics card or in data saver mode an icon stands in place of
  each picture. People who ask for less motion see still pictures and a slideshow that
  only moves when they press a button.
- The slideshow can be stopped with a button, waits while the mouse or the keyboard is on
  it, and has arrows, so nobody has to drag.
- A new type of event needs an icon in `event-types.ts` and a model in
  `src/components/picture/models/`.
