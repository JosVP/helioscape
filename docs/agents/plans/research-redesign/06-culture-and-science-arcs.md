# Plan 06 — Earth recovery, culture and ongoing science

**Depends on:** Plan 02. Map redesign is optional for this work. Split Earth content from the
arc presentation/cadence changes. Coordinate Dense Living with 04A and Circular Earth/Atomic
Sorting with 03B/04B so the catalogue does not run ahead of actual outcomes.

## 06A — Earth shows the outcome

- [Research tracks](../../../../public/data/research-tracks.json) and
  [culture events](../../../../public/data/culture-events.json): author Ocean Cleanup,
  Atmospheric CO2 Drawdown, Ocean Acidification Reversal, Soil Restoration Network,
  Rewilding at Scale and Circular Earth against the proposal's gates, each with a distinct
  event and visible endpoint. Include Dense Living's compact-city change and the Earth
  events for Atomic Sorting and Food Synthesis in their owning release. Reuse matching
  existing copy/art. Keep Automated Food Systems' land-use history, not an economic buff.
- [TechEffectService](../../../../src/app/core/systems/tech-effect.service.ts),
  [culture trigger](../../../../src/app/core/systems/culture-event-trigger.service.ts) and
  [planet overview](../../../../src/app/features/planet-panel/overview/overview.component.ts):
  choose one event path per completion with the due year and durable occurrence identity. Derive
  recovery vignettes from completed nodes, not opening/reading the event. Keep effects visible
  without forcing a single environmental faction. No Earth budget, stockpile or restoration
  simulator. Agree the visual baseline and distinct endpoints before authoring their copy/assets.
- Keep new content data-driven. For missing POC art, use `public/assets/ai/vignettes/earth-recovery/`
  with `coast-cleanup.svg`, `climate-recovery.svg`, `ocean-recovery.svg`, `soil-recovery.svg`,
  `rewilding.svg`, `last-quarry.svg` and `compact-city.svg`, **1280×720** placeholder SVGs.
  For new event portraits without matching art use `public/assets/ai/svg/portraits/ce_<event-id>.svg`,
  **512×512** placeholder SVGs. Reuse cues; no new sound required. Track replacements in TODO
  when mock content/assets are introduced.

## 06B — Arcs are records, not research jobs

- [Arc data](../../../../public/data/research-arcs.json) and
  [ResearchArcService](../../../../src/app/core/systems/research-arc.service.ts): keep Hadal
  Exploration as a real research programme after Fusion Science, with authored Deep Ocean
  outcomes and due chronology. Keep Hunt for Life independent of Hadal for current Europa/
  Enceladus contracts. Remove the Fusion Science-only “completed lens” placeholder; the lens
  arc comes with a working project. No findings unlocked solely by presentation.
- [Outpost findings reducer](../../../../src/app/core/services/game-state/colonization-outpost-findings.reducer.ts)
  and [arc panel presenter](../../../../src/app/features/research-hub/research-arc-panel.presenter.ts):
  build one Understanding the Universe roster from commissioned outposts and their persisted
  operating/finding facts. Keep 100 fixed staff and the first major finding at +60 years.
  Author any later per-site findings and event references before enabling them; no repeating
  rewards or formula-based discoveries. Use Operational/Ongoing with restrained motion (static
  in reduced motion); finite arcs show progress toward their authored conclusion. No roster
  completion requirement, extra research slots or generic speed boosts.

## Verification

- Run `npm test -- --watch=false --include='**/research-arc*.spec.ts' --include='**/culture-event-references.spec.ts' --include='**/research-outpost-findings.integration.spec.ts'`.
  Add restore/catch-up at actual completion and founding +60, one-shot event/arc log, correct
  Earth endpoints without event acknowledgment, and no change to existing moon-life findings.
  Build; inspect distinct Earth visuals, coexistence of land-use and shared engineering, and an
  outpost roster that remains ongoing after the last authored finding.
