# Styles and platform behavior

## CSS design tokens

All tokens are CSS custom properties on `:root`. Components reference tokens and never hardcode
colours, fonts, spacing, radius or transitions. Use SCSS, scoped component styles and no deep selectors.

## Audio autoplay policy

Browsers and Tauri webviews block audio until the first user interaction.
`AudioService.initialise()` runs in a first-click handler owned by `GameShellComponent`, never in a
constructor or `ngOnInit`. Resume the `AudioContext` after the interaction and remove the listener.

## Linux / Steam Deck

Tauri uses WebKitGTK on Linux. The Steam Deck runs SteamOS (Linux). Current direction is to ship
Tauri for Windows and Mac, assess Linux/Steam Deck support before launch, and reconsider wrapper
technology only if required. Do not block development on this launch decision.
