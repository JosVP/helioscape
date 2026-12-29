# Styles and platform behavior

## CSS design tokens

All tokens are CSS custom properties on `:root`. Components reference tokens and never hardcode
colours, fonts, spacing, radius or transitions. Use SCSS, scoped component styles and no deep selectors.

The shared palette in `src/styles/tokens.scss` samples [UI-v2](../visual-mockups/UI-v2.png):
navy `#01101e`, panel `#01192a`, card `#143f6a`, cyan `#00ffff` and action gold `#facf55`.
Supporting shades preserve readable contrast. Keep UI-v3 layouts/icons, unframed gear/notification
icons and no UI glows. Orrery top and bottom chrome use dark navy with gold outlines and dividers;
the speed selector has a gold hexagonal outline. Avoid extending gold borders to every panel.

## Audio autoplay policy

Browsers and Tauri webviews block audio until the first user interaction.
`AudioService.initialise()` runs in a first-click handler owned by `GameShellComponent`, never in a
constructor or `ngOnInit`. Resume the `AudioContext` after the interaction and remove the listener.

## Linux / Steam Deck

Tauri uses WebKitGTK on Linux. The Steam Deck runs SteamOS (Linux). Current direction is to ship
Tauri for Windows and Mac, assess Linux/Steam Deck support before launch, and reconsider wrapper
technology only if required. Do not block development on this launch decision.
