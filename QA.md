# Orbit 4.0 verification

## Chrome

These are manual browser checks on the development build. The phone and tablet checks used responsive frames in desktop Chrome. Test records were removed after the checks.

| Area | Verified |
| --- | --- |
| Dashboard | Desktop list and grid, archive, upcoming, attention queue, dark mode, filtering down to no matches, reset, sort, spotlight arrows and thumbnails |
| Search | Platform query, keyboard navigation, Enter opens the selected result, mobile title search |
| Editor | Creation on desktop and at 390 px, real WebP upload on desktop, artwork selection, time and platform conflict, notes, editing, duplicate draft defaults, cancel and persistence across reload |
| Release actions | Checklist update and undo of deletion with progress intact, reminders, copy brief, return to details, JSON and calendar downloads. Compared the downloaded event with the exported record |
| Board | Drag between desktop columns, stage picker at desktop and phone width, undo |
| Calendar | Desktop drag to date, undo, new release date preset, month navigation, agenda, phone rescheduling, cross-month move and undo, shared-slot warning |
| Viewer | Interactive CSS vinyl and film reel, forward and reverse drags, momentum, arrow key, spin, stop, front and back, flat cover, nested details viewer and missing-WebGL message |
| Layout | Desktop window 1363 × 936. Responsive checks at 320, 390 and 820 px. Tested narrow dialog widths and checked for horizontal overflow |

## Graphics and automated checks

- The separate graphics run uses Three.js with ANGLE and Mesa llvmpipe. It renders the production scene with a Node canvas texture adapter. Both objects passed the two-size color readback check. Spin, slide, flip and tilt each changed pixels in the expected half of the frame.
- The browser check uses native browser textures and WebGL 2 when available. Chrome in the review environment could not create a WebGL 2 context, so only the fallback branch was exercised in the browser.
- Run `npm test` for 26 tests covering dates, filters, validation, geometry, gestures, readiness, workflow data, export and graphics error cases.

## Remaining device checks

A real WebGL 2 browser, physical touch gestures, reduced-motion OS settings, and Safari/Firefox remain unverified. For a hardware check, use **VP → Test 3D rendering**, open a film and a single, drag each disc in both directions and flip both sleeves. Rotate the device while the viewer is open. With reduced motion enabled, the viewer should skip its entrance spin and offer **Step**.
