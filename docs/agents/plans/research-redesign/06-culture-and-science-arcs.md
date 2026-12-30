# Plan 06 — Earth recovery, culture and ongoing science

**Depends on:** Plan 02. Map redesign is optional for this work. Split Earth content from the
arc presentation/cadence changes. Coordinate Dense Living with 04A and Circular Earth/Atomic
Sorting with 03B/04B so the catalogue does not run ahead of actual outcomes.

**Implementation:** 06A and 06B are implemented. Earth recovery has five distinct completion
events and overview endpoints, independent of event acknowledgment and land-use identity.
Hadal Exploration is a forty-year timed programme after Fusion Science; its dated survey is
recorded once in Deep Ocean Exploration. The Research Hub's **Science records** control shows
ongoing arcs and a single commissioned-outpost roster, with persisted finding dates and POC notices.
Initial authored outpost findings and their project delay metadata now share the +60-year baseline;
later site-specific findings, moon-life content and independent eligibility remain unchanged.
No Fusion-gating proposal, new lens project, discovery formula, reward or research slot was added.

The Plan 04 release supplies Dense Living, Atomic Sorting, Circular Earth and Food Synthesis
events, plus compact-city/Last Quarry Earth figures. The remaining Earth recovery endpoints and
science-arc work below are delivered by Plan 06.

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

Focused tests and the full regression suite pass, including due-year catch-up, save/load,
unread Earth endpoints, both land-use choices, all eight outpost worlds and the still-ongoing
roster after its last authored finding. Production build and asset-reference checks pass.
Rendered component checks cover all seven Earth figures and ongoing versus finite science panels.
A fresh browser campaign confirmed that Ocean Cleanup displays Clean Shorelines before its culture
event is acknowledged and adds Deep Ocean Exploration to Science records without granting a
finding. The Earth figure and populated records were inspected at 100% and 150% UI scale. Hadal
findings and the commissioned-outpost roster were verified with automated checks, not a full
browser playthrough. Final artwork remains tracked in TODO, not an implementation blocker.

- Run `npm test -- --watch=false --include='**/research-arc*.spec.ts' --include='**/culture-event-references.spec.ts' --include='**/research-outpost-findings.integration.spec.ts'`.
  Add restore/catch-up at actual completion and founding +60, one-shot event/arc log, correct
  Earth endpoints without event acknowledgment, and no change to existing moon-life findings.
  Build; inspect distinct Earth visuals, coexistence of land-use and shared engineering, and an
  outpost roster that remains ongoing after the last authored finding.
