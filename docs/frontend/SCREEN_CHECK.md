# Screen check

Navbar, footer, login pages, profile and error pages on six sizes, in light and
dark mode. Last check: 2026-12-25.

Sizes: 360 × 740, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900, 1920 × 1080.

## Result

17 screens × 6 sizes × 2 modes = 204 checks. All pass after the fixes below.

| Screen | States checked | Result |
| --- | --- | --- |
| Navbar and footer | Home, Explore, About | ✅ |
| Phone menu | Visitor, logged in | ✅ |
| Log in | Empty, with mistakes | ✅ |
| Create account | Empty, with mistakes | ✅ |
| Forgot password, new password | Empty | ✅ |
| Type the code | With a long email | ✅ |
| Profile | Filled, with a mistake | ✅ |
| Not allowed, page not found, event not found | – | ✅ |

"Something broke" was checked with the API switched off, on 360 dark and 1440
light. It passes too.

## What every check looks at

- Nothing is wider than the page and no text is cut.
- Links and buttons in the page are at least 44 px high.
- The [axe](https://github.com/dequelabs/axe-core) rules for WCAG 2.2 AA: colour
  contrast, labels, names of links and buttons, order of headings, page areas.
- No errors in the browser console.
- A screenshot, looked at by eye.

## Found and fixed

| Where | Problem | Fix |
| --- | --- | --- |
| Login pages, 1024 | The form touched the orange side | More space at both sides |
| Login pages, 1920 | The 3D seats were small and went past the text | Bigger seats, own 3D centre |
| Sidebar | A normal name was cut, "Ayesha Ra…" | The name uses two lines |
| Page not found | No footer and no "Skip to content" link | Same frame as the other pages |
| Something broke | No main heading, sometimes no tab title | Main heading and tab title added |
| Explore | Headings jumped from level 1 to 3 | "8 events found" is a heading now |
| Sidebar, login pages | Logo was outside every page area | It is in the header area now |
| Navbar | Name of the profile link did not fit its text | Name is hidden text in the link |

## Not checked

Real phones, Safari and Firefox. The check used Microsoft Edge with the window
set to each size. Real phones follow when the website is online.
