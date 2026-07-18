# Gameplay and Logic Audit

Potential inconsistencies found during structural refactoring. This file records evidence only;
items need separate gameplay decisions before behavior changes.

## Active

### GameStateService remains a broad cross-domain mutation facade

- **File**: `src/app/core/services/game-state.service.ts`
- **Evidence**: even after signal/read-model extraction into `game-state.store.ts`, the service still
  exposes public mutation methods for time, research, planet unlocks, terraforming, culture events,
  Mercury, Dyson, milestones, colonists, Earth flags, bio phases, and transit queues.
- **Risk**: feature work touching one domain often needs to load and reason about unrelated mutation
  APIs, increasing context cost and cross-domain coupling risk.
- **Follow-up**: introduce focused domain state facades over the shared store when call sites can move
  by domain without creating thin delegation noise.
- **Found**: 2026-07-18

### Angular TestBed DocumentToken cycle affects Mercury build coverage

- **File**: `src/app/core/systems/mercury-build.service.spec.ts`
- **Evidence**: 17 of 33 cases pass, while 16 cases and their setup hooks fail before assertions with
  the same `NG0200` `DocumentToken` cycle seen in the research suite.
- **Risk**: queue progression, resource deduction, completion effects, and part of placement behavior
  cannot currently act as executable regression coverage.
- **Follow-up**: fix the shared Angular test environment, then rerun all service suites.
- **Found**: 2026-07-17

### Research service spec cannot initialize Angular TestBed

- **File**: `src/app/core/systems/research.service.spec.ts`
- **Evidence**: all 27 cases fail before assertions with `NG0200: Circular dependency detected for
  InjectionToken DocumentToken` through `RendererFactory2 → EventManager`.
- **Risk**: research orchestration lacks executable regression coverage despite tests being present.
- **Follow-up**: repair shared Angular test environment/providers; pure state reducers now have separate
  non-TestBed coverage.
- **Found**: 2026-07-17

### Mercury-zone planet unlock is defined but rejected by runtime validation

- **Files**: `planet-static.model.ts`, `planet-data.validation.ts`, `planets.json`
- **Evidence**: `PlanetUnlockDefinition` includes `mercury_zone_selected`, but `validateUnlock()` has no
  matching switch case and falls into an error claiming only start, mission, phase, or year are valid.
- **Risk**: validating otherwise valid Mercury-zone-gated planet data reports corruption.
- **Follow-up**: add explicit validation and coverage after confirming required `eventId`/`setFlag` rules.
- **Found**: 2026-07-17

### Save and settings persistence have no direct unit coverage

- **Files**: `src/app/core/services/save.service.ts`, `settings.service.ts`, `save/save-migration.ts`
- **Evidence**: no matching `save.service.spec.ts` or `settings.service.spec.ts` exists.
- **Risk**: storage failures, migration regressions, and CSS presentation hooks are only caught by
  integration testing; production build proves types, not persistence behavior.
- **Follow-up**: add browser-storage tests, pure migration fixtures for every save version, and a
  presentation-hook test under jsdom.
- **Found**: 2026-07-17

### Research legacy adapters discard cost and prerequisite information

- **Files**: `src/app/core/services/data/research-data.catalog.ts`, research consumers
- **Evidence**: `toLegacyTechNode()` and `toLegacyResearchTrack()` set `rpCost: 0` for every node.
  Track conversion also maps only `prerequisites[0]` into `prerequisiteTech`.
- **Risk**: consumers using legacy `TechNode` or `ResearchTrack` see different costs and dependency
  graphs than consumers using canonical `ResearchNode`.
- **Follow-up**: remove legacy shapes or define an explicit, lossless compatibility policy.
- **Found**: 2026-07-17

### Static data advertised immutable but returned as mutable references

- **Files**: `src/app/core/services/data/*.catalog.ts`
- **Evidence**: catalog array getters return stored arrays directly.
- **Risk**: accidental consumer mutation can change global content at runtime and create order-dependent
  gameplay behavior.
- **Follow-up**: use readonly model arrays and readonly return types, or return defensive copies where
  mutation is expected.
- **Found**: 2026-07-17

## Resolved

_(Move items here only after gameplay behavior and tests are agreed.)_
