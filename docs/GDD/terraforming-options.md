# HELIOSCAPE — TERRAFORMING PHASES, OPTIONS & EVENTS

## Sub-GDD v5. DEFINITIVE VERSION.

## ⚠️ Supersedes all previous versions (v1–v4) and the Pluto appendix file.

## Feed only this file to AI coding tools. All prior versions are obsolete.

_Caveman-compressed. Per-planet. Per-phase. Science-grounded._

---

## DESIGN RULES

**Infrastructure always addable. Physical acts are not.**
Paths = first choice, not a cage. Any infrastructure option can be layered onto any previous choice. Only physical irreversibles are locked (see Irreversibles section). Everything else — mirrors, shields, factories, boosts — always available.

**Events sit on top of phases.** Events interrupt, complicate, or assist a phase. They do not replace phase choices. Each phase has a pool of 2–3 possible events. Whether any event fires is RNG. Which event fires (if one does) is also RNG from the pool. This creates unpredictability that differs per playthrough — a quiet phase feels like a small relief; an interrupted one creates tension.

**Orrery infrastructure follows physical location.** Large systems that are genuinely orbital or space-based appear in the orrery at exaggerated scale. Surface and in-atmosphere systems remain implied through planet visuals, state, and UI. The Venus Orbital Volatile Depot and Orbital Deployment Network are orbital infrastructure. The Atmospheric Processing Fleet operates inside Venus's upper atmosphere and is not rendered as an oversized orbital ship.

**Event trigger probability: ~65–70% chance of one event per phase.** Never more than one event per phase. Events fire only within the first 60–65% of a phase to avoid late-phase awkwardness.

**Event impact = percentage-based, not fixed years.**

- Handled well (fast response): ~10–15% phase extension or minor component cost
- Partially handled (slower response): ~20–30% extension or moderate cost
- Ignored / time expired: ~40–60% extension or significant damage
- No reversals of completed progress. Delays and damage only.

**Dialog timer rule.** Time does not pause during event dialogs. Response window shown as countdown bar on dialog. "Handled well" option greys out first, then "partially handled", leaving "ignored" as auto-default if timer expires. Setback always applies going forward from event trigger — never retroactively.

**Event mix: ~70% negative, ~30% positive or neutral-choice.** Planets feel alive, not just hostile.

---

## ENERGY & MANUFACTURING REALITY

Dyson panel production begins at Mercury Year ~20. At Year 20: effectively 0% Dyson. Rough trajectory:

| Game Year | Dyson %   | Practical implication    |
| --------- | --------- | ------------------------ |
| 20        | ~0%       | Production just starting |
| 40–60     | 0.01–0.5% | Early trickle            |
| 80–120    | 1–5%      | Scaling phase            |
| 150+      | 5–20%     | Industrial capacity      |

Power is never the early bottleneck. **Mercury manufacturing throughput is always the constraint.** Dyson energy becomes the enabler for mid-game processes: atmospheric processors, vortex engines, electrochemical platforms, long-range power beaming to Titan.

---

## DYSON PANEL SHADE — VENUS

To shade Venus, panels repositioned from Mercury orbit (0.39 AU) to Sun-Venus L1 (~0.72 AU). At 0.72 AU panels receive ~30% of Mercury-orbit solar flux — still generate and transmit at reduced yield. Repositioning = ~70% output loss per diverted panel. No new hardware; real ongoing Dyson output cost. Slider mechanic in HUD: player sets % allocation, cooling curve and Dyson output update in real time. Fully reversible at any time.

---

## JOVIAN MOON DECISIONS — OVERVIEW

Three Galilean moons available as major strategic resources. Titan is NOT moved — too massive, resource profile doesn't justify inner-system transit. Titan stays at Saturn; nitrogen extracted there in place via automated factories.

**Moon assignment:**

- **Europa** → Venus impact only (Opening Decision Choice B), moon destroyed. This remains the only moon relocation and crash in the game.
- **Callisto** → permanent export network for Mars OR Wild Venus. Callisto stays in native Jupiter orbit.
- **Ganymede** → permanent export network for Mars OR Wild Venus. Ganymede stays in native Jupiter orbit.

**Mutual exclusions summary:**

- Europa's dedicated impact mission is independent from Ganymede and Callisto exports.
- Each export source serves only one destination. Assigning Ganymede to Mars prevents a Ganymede-to-Venus network, while Callisto remains available.
- Export selection happens only in the destination's Phase 4 water modal.

**Export infrastructure and timing:**
Selecting an export queues every missing source component in one action: Ice Extraction Complex, Mass Driver Package, and Dyson Energy Relay, all targeted explicitly to Ganymede or Callisto. Delivery begins when the committed choice activates. Progress is deterministic from activation year and the authored extraction rate, capped at the authored required-water target.

**Moon comparison:**

| Moon     | Diameter | Ice content         | Radiation env.      | Export output         | Operating safety |
| -------- | -------- | ------------------- | ------------------- | --------------------- | ---------------- |
| Europa   | 3,122 km | ~2× Earth's oceans  | High (inside belts) | N/A                   | N/A              |
| Ganymede | 5,268 km | ~55× Earth's oceans | High (inside belts) | High (40 units/year)  | Lower            |
| Callisto | 4,820 km | ~40× Earth's oceans | Low (outside belts) | Lower (25 units/year) | Higher           |

All three have far more water than either Mars or Venus needs. Even 2–5% of any one moon's ice shell is sufficient for full ocean coverage.

**Water delivery mechanics — how ice gets from moon to planet:**

_Europa → Venus crash:_ No extraction. Water delivered via impact. Uncontrolled global distribution. Moon destroyed.

_Jovian export → Mars:_ Ice is extracted and launched from the selected source while it remains at Jupiter. Packages ablate during atmospheric entry or impact selected surface locations.

_Jovian export → Venus:_ The same Jupiter-based network sends packages inward. Venus's substantial nitrogen atmosphere causes complete ablation before the surface, delivering atmospheric water vapour that eventually rains down.

_Ganymede vs Callisto:_ Callisto sits outside Jupiter's radiation belts — significantly safer to operate equipment, lower maintenance. Ganymede has its own magnetosphere — EM complexity, interesting interaction with Mars's magnetic protection. Callisto is the cleaner engineering choice; Ganymede the more dramatic.

---

## MARS — TERRAFORMING PHASES

---

### PHASE 1 — WARMING / ATMOSPHERIC THICKENING

_Goal: raise pressure from ~0.006 atm toward ~0.5–1 atm. Liberate O₂, CO₂, water from rock and ice. Raise mean surface temp above 0°C. Resulting atmosphere will be ~100% O₂ — flammable, unbreathable. Phase 2 corrects this._

**CHOICE A — Orbital Laser Arrays**
Solar-pumped arrays built at Mercury, mass-driver deployed to Mars orbit. Thermolysis melts surface rock above ~4000°C. ~750 kg O₂ + CO₂ per m³ melted. Polar ice vaporises into steam clouds. Lava fields, ash-snow, lightning. Most dramatic visual arc. Arrays reusable for Titan nitrogen extraction after phase ends.

- Base timeline: 60–80yr
- Colonists: underground or orbital habitats only. Surface uninhabitable during operation.

**CHOICE B — Statite Mirror Array**
Orbital reflectors concentrate sunlight on surface. Gentler heat, no thermolysis. Greenhouse cascade and polar sublimation. Surface survives intact. Early dome settlements feasible.

- Base timeline: 90–120yr
- Mirrors repositionable later: shade, day/night targeting, specific geology focus.

**CHOICE C — Polar Nuclear Detonations**
High-altitude thermonuclear detonations above poles. Fast atmospheric shock trigger. Even total polar liberation only raises pressure to ~15 mbar — far below target. Detonations start the cascade; full thickening still needs decades.

- Base timeline: detonation campaign 5–10yr + cascade 40–55yr = ~45–65yr total
- Thermonuclear (fusion) weapons: much lower fallout than fission
- Long-lived isotopes (Cs-137 ~30yr half-life, Sr-90 ~29yr): ~100–150yr to safe levels at poles
- Global contamination: low-level; dome colonisation viable elsewhere within 5–10yr post-detonation
- Polar surface: inaccessible ~100–150yr. Clean polar water unavailable until then.
- CE chain: fallout monitoring, pole exclusion zone, fossil site and clean polar water events delayed ~150yr but high payoff

---

**BOOSTS — Phase 1**

_Super Greenhouse Gas Factories (SGGF)_
Two sub-options, both Dyson-powered with Mercury-built surface components. Compatible with all paths. Can run both variants simultaneously.

- **Long-lived (CF₄ / SF₆):** 10,000–23,000× warming power vs CO₂. Most effective per unit of production. **Effectively permanent commitment** — CF₄ atmospheric lifetime ~50,000yr, SF₆ ~3,200yr. Shutting down the factories does not meaningfully reduce atmospheric concentration on any human-relevant timescale. Architect tag.
- **Short-lived (Methane / N₂O):** 20–300× warming power vs CO₂. Continuous factory operation required to maintain effect. Gases dissipate within decades after shutdown. Genuinely reversible. Naturalist tag.

Both variants: 10–20yr acceleration on reaching target temperature.

_Polar Albedo Darkening_
Spread dark particulate (carbon black) on polar ice. Lowers reflectivity, accelerates sublimation. Low Mercury cost. 5–10yr acceleration on warming start. Only useful with A or B — irrelevant for C.

---

**EVENT POOL — Phase 1**

_[A] Beam Degradation Feedback (negative)_
The atmosphere the lasers are creating increasingly scatters their own beams. Mid-phase: penetration efficiency drops ~30%. Options: increase array power draw (Dyson cost, no delay) / accept reduced efficiency (10–15% extension) / begin soil-prep rotation early (different Mercury component type). Self-defeating feedback — a natural consequence of the path's own success.

_[B] Global Dust Storm (negative)_
Mars dust storms can cover the entire planet for months to years (real: 2018 event lasted 8 months). Increases surface albedo, directly counteracting mirror warming. Options: wait it out (moderate delay, storms can recur each Martian year) / SGGF thermal compensation (Mercury queue) / expand mirror array (Dyson + component cost). Storms can recur on this path.

_[C] Volcanic Sulphur Cascade (negative, echoes forward)_
Seismic activity from detonations reactivates major volcanic features. SO₂ released into forming atmosphere mixes with water vapour → sulphuric acid compounds. Doesn't harm Phase 1, but creates a chemistry complication: Phase 2 atmosphere needs SO₂ scrubbing before breathable. Adds minor conditional component cost to Phase 2 regardless of nitrogen choice.

_[A/B/C] CME Strike (negative)_
If magnetic protection not yet active: major CME damages orbital infrastructure (arrays or mirrors). 15–30% output loss; replacement queue from Mercury required. Also strips 5–10% of any atmosphere already built. Primary mechanical incentive to prioritise magnetic protection. If protection is active: deflected cleanly.

_[A/B/C] Subsurface Volatile Pocket (positive)_
Seismic or drilling data reveals large subsurface CO₂/water reservoir. Option: trigger early release (5–10% phase acceleration, but planned colony location at that site becomes geologically unstable — must shift) or leave sealed (no benefit, no risk). Player chooses.

---

### PHASE 2 — NITROGEN IMPORT

_Goal: dilute ~100% O₂ atmosphere with N₂ toward 21% O₂ / 79% N₂._

**CHOICE A — Titan Nitrogen Strip** _(irreversible)_
Titan stays at Saturn — it is NOT moved. Automated factories launched from Mercury as unmanned component packages (~7–10yr transit). Factories + mass driver on Titan compress and launch nitrogen tanks toward Mars (~3–4yr transit per package). Pipeline takes time to establish; once running it is continuous. Powered by Dyson long-range beaming only — solar flux at Saturn (~14 W/m²) is insufficient for industrial-scale operations. Requires a **Dyson relay station**: a dedicated Mercury-built orbital component (~5yr build, moderate rare metals cost) that must be queued before factory transit begins.

The relay establishes a tightly collimated laser link from the inner swarm to Titan range. If Phase 1 Choice A (laser arrays) used: arrays can be redeployed to power Titan factories, shortening Phase 2 timeline by ~10–20yr.

- Base timeline: 30–50yr once pipeline running (add ~10yr for factory transit/setup)
- Irreversible: Titan atmosphere permanently removed. Titan terraforming locked forever.

**CHOICE B — Venus Nitrogen Export** _(cross-planet dependency)_
Venus's atmosphere after CO₂ removal is mostly nitrogen at ~3× Earth's atmospheric pressure — far more than Venus needs for an Earth-like atmosphere. Venus exports this surplus via mass driver to Mars. Both planets benefit: Mars gets needed nitrogen, Venus solves its excess nitrogen problem simultaneously.

Requires: Venus must be in or past its Phase 2 (CO₂ Removal) to have exportable surplus. Strategic incentive to synchronise both planetary timelines. The Kurzgesagt Mars transcript references this directly: "it would be much more convenient to have nitrogen left over from terraforming Venus on the side."

- Base timeline: 40–70yr depending on Venus phase progress and mass driver capacity
- Titan preserved. Cross-planet narrative interdependence.

**CHOICE C — Regolith Extraction**
Mars regolith contains nitrogen compounds. Surface atmospheric processors extract and release N₂ gradually. Fully independent — no other planet or moon involved.

- Base timeline: 80–120yr
- Dyson-powered processors + Mercury component queue
- Titan and Venus unaffected

---

**BOOST — Phase 2**

_Accelerated Processor Array_
Additional surface processors. Choice C only. Mercury component cost. Linear throughput increase.

---

**EVENT POOL — Phase 2**

_[A] Titan Seasonal Storm (negative)_
Titan's hydrocarbon weather is tied to Saturn's ~29yr year. Mid-phase: major storm season reduces factory output ~40%. Options: reinforce factories (Mercury components, small delay) / reroute to secondary extraction zones on Titan (moderate delay, no cost) / ride it out (longer delay). Predictable in-universe — player was warned this season was coming. Unavoidable, only mitigable.

_[B] Venus Supply Disruption (negative)_
Venus's mass driver capacity gets temporarily redirected for a Venus-side logistics event. Nitrogen supply to Mars slows or halts for a period. Options: bridge with temporary Titan extraction supplement (small Mercury launch, fills gap) / wait for Venus capacity to restore (moderate delay). Cross-planet dependency creates a new event class: problems on one planet affecting the other.

_[C] Processor Sinkhole (negative)_
Large-scale subsurface extraction creates voids in the regolith. A network of processors in one region subsides. Infrastructure damaged; extraction rate drops. Options: relocate processor network to new site (Mercury components + moderate delay) / reinforce current site (higher Mercury cost, faster recovery). Scratch the version from v2 that mentioned this happening beneath colonies — processors are in uninhabited extraction zones.

_[A/B/C] Nitrogen Sink Discovery (positive)_
Unexpected mineral formations in Mars's upper crust are absorbing newly released nitrogen. A natural sink is partially neutralising Phase 2 progress. Could be bad — or options: study it (small research bonus, minor delay) / disrupt the formations to release nitrogen (small acceleration) / leave it (minor ongoing reduction in effective N₂ accumulation rate). First instance of Mars's geology actively interacting with the terraforming process.

---

### PHASE 3 — MAGNETIC PROTECTION

_Addable at any phase. Earlier = better. Each 50yr unshielded after atmospheric completion: ~2–5% atmospheric loss to solar wind. Not catastrophic short-term; accumulates. Narrator acknowledges delay if player waits._

**CHOICE A — L1 Electromagnetic Shield**
Superconducting ring at Sun-Mars L1. Deflects solar wind upstream. Full planet coverage. No Mars surface construction. Continuous Dyson power draw — no fusion threshold required. L1 is an unstable Lagrange point (23-day station-keeping cycle); requires ongoing minor correction.

- Build timeline: ~20–25yr

**CHOICE B — Equatorial Charged Particle Ring**
Superconducting loop in Mars equatorial orbit. Toroidal magnetosphere. More robust. No L1 drift. Larger Mercury investment. Same Dyson power requirement. Generates low-level EM interference with early surface electronics during initial operation — surface infrastructure shielding upgrade required (minor Mercury cost, one-time).

- Build timeline: ~30–35yr

---

**EVENT POOL — Phase 3**

_[A] L1 Station Drift (negative)_
An unusually strong solar wind period pushes the shield off L1 position. Protection lapses temporarily. Atmosphere strips a small percentage. Options: emergency correction burn (Mercury fuel cost, brief gap accepted) / deploy backup positioning thrusters (higher Mercury cost, gap minimised). Confirms why monitoring is required.

_[B] Magnetic Resonance Anomaly (negative)_
As the equatorial ring energises, unexpected resonance frequencies interact with Mars's subsurface ferrous deposits. Minor surface vibrations damage fragile early measurement equipment in one region. Options: recalibrate ring frequency (small delay in full protection) / reinforce affected surface equipment (Mercury components). One-time event; ring is stable after recalibration.

_[A/B] CME During Construction Gap (negative)_
If protection not yet active and a major CME strikes: atmosphere strips 5–15%. The most impactful negative consequence in the game for deferring this phase. Hard incentive to prioritise protection. If protection is active and a CME event is rolled: deflected cleanly — becomes a positive CE (narrator: "the shield held").

_[A/B] Deep Core Reading (positive)_
Magnetic field deployment reveals previously undetected data about Mars's deep interior. Partially molten regions identified. Potential future geothermal drilling sites flagged. Small research bonus; geothermal drilling becomes available as an Always Available infrastructure option. No cost, no delay.

---

### PHASE 4 — WATER DELIVERY

**CHOICE A — Ganymede Export**
High-output, lower-safety permanent network. One commit queues the Ice Extraction Complex, Mass Driver Package, and Dyson Energy Relay at Ganymede. At 40 water units/year, the 1,000-unit target completes in 25 years. Ganymede remains at Jupiter.

**CHOICE B — Callisto Export**
Lower-output, higher-safety permanent network. The same three components are targeted to Callisto. At 25 water units/year, the 1,000-unit target completes in 40 years. Callisto remains at Jupiter.

**CHOICE C — Asteroid Belt Ice Redirects** _(always available, no commit window)_
Multiple C-type asteroids (~10% water by mass). No life implications. Controllable rate.

_Slider mechanic:_ set number of redirected asteroids. Projected water coverage shown as range (e.g. "35–65% surface coverage"). Actual outcome varies — composition differs between bodies. Below expected: queue additional redirects (new range, overshoot risk). Overshoot: higher sea levels, some planned coastal sites flooded — not catastrophic, reshapes available land. Each redirect = small Mercury launch package.

- Base timeline: 60–100yr for full coverage
- Can run in parallel with either export network to supplement delivery rate

---

**EVENT POOL — Phase 4**

_[A] Moon Trajectory Correction (negative)_
Mid-transit or during early orbital operations: gravitational interaction creates a trajectory deviation or orbital resonance issue. Correction burn required. Mercury fuel cost. Small delay if handled. Ignored: significant orbital deviation, large correction later, moderate delay.

_[A] Unexpected Excavation Instability (negative)_
Ice extraction opens a large sub-surface void in the moon that causes a regional collapse. Extraction rate from that region drops until equipment is repositioned. Options: reroute extraction operations to new moon region (Mercury component cost, small delay) / accept reduced extraction rate (phase extends 15–20%).

_[B] Composition Mismatch (negative)_
Several redirected asteroids turn out to be M-type misclassifications (metal-rich, minimal water). Delivery below projection — pushes toward low end of estimated range. Options: queue additional redirects (new roll, overshoot risk) / accept lower ocean coverage (bio phase begins with less water, restricted starting conditions).

_[A/B] Ocean Chemistry Surprise (negative)_
Early accumulated water dissolves surface minerals from Mars's altered lava plains more aggressively than modelled. Initial oceans are more saline and slightly acidic. Bio phase starting conditions impacted — fewer pioneer organisms can tolerate early ocean chemistry. Options: deploy mineral buffering compounds (Mercury components, normalises chemistry, bio phase starts normally) / accept restricted pioneer palette (bio phase begins with fewer organism options, eventually recovers). Scientifically: early planetary oceans are typically more mineral-rich than mature ones.

_[A/B] Inland Sea Discovery (positive)_
Water accumulates in a previously uncharted low terrain basin, forming an unexpected large inland sea ahead of schedule in a geologically interesting area. CE: early colonists discover the unplanned sea. Narrative debate about settlement plans. Small bonus: inland sea location becomes premium settlement site.

---

## VENUS — TERRAFORMING PHASES

---

### OPENING DECISION — SPIN CHOICE (Venus Unlock, ~Year 20)

_Made immediately when Venus unlocks. Binding._

Before any cooling infrastructure is queued, the player chooses Venus's long-term rotational identity. This cannot be changed once impacts are authorised.

**Choice A — Wild Venus:** no spin-up. Proceed to Phase 1 immediately at standard starting temperature. Retains Venus's ~117 Earth-day solar day. Habitability handled by terminator rail cities and Always-Available orbital day/night mirrors. Water delivered later (Phase 4) via asteroid belt or a permanent Ganymede/Callisto export network.

**Choice B — Europa Impact:** authorise a single Europa redirect. Mercury automatically queues the Europa Anchoring Network, Europa Redirection Array, and Europa Guidance Fleet in that order; each launches to Europa when built. The deterministic 60-year redirection starts only once all three are operational at Europa. **Phase 1 cannot begin until impact.** The impact adds ~60°C above the standard Venus baseline, extending Phase 1 versus Wild Venus. Water and spin are delivered as a single event. Shade-mirror work proceeds in parallel, but active cooling begins after impact. Result: a **2–8 Earth-day solar day**, determined by final impact geometry, and fixed 40% ocean coverage. Once committed, there is no abort, random failure, or corrective gameplay; mission timing and ocean coverage do not vary.

_Spin direction: prograde. The Europa impact accelerates Venus to a 2–8 Earth-day solar day, depending on final impact geometry. The sun rises in the east._

_There is no two-moon Venus path. A single Europa impact is the only crash option in the game; Callisto and Ganymede stay at Jupiter as export sources for Mars or Wild Venus._

_Why impacts must precede cooling, not follow it:_ a moon impact converts an enormous quantity of kinetic energy to heat on impact — enough to partially melt Venus's crust and drive a supercritical steam/CO₂ atmosphere. Cooling a Venus and then crashing a moon into it would be self-defeating. The correct sequence is always: impact → then begin the long cooling project. The cooling is starting from a harder position but with water and spin already delivered.

---

### VENUS — WATER AND OCEAN COVERAGE TIERS

Two distinctly different end-state ocean coverages, visible from orbit as different planet textures:

| Path                     | Water source                                 | Ocean coverage                                     | Solar day                        | Landscape character                                                                   |
| ------------------------ | -------------------------------------------- | -------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------- |
| Wild Venus (Choice A)    | Asteroid belt, or a Ganymede/Callisto export | ~10–20% (belt only) up to ~35–50% (export network) | ~117 Earth days (unchanged)      | Rocky with inland seas if belt-only; Earth-like land/ocean mix with sustained export. |
| Europa Impact (Choice B) | Single Europa impact (prograde)              | 40%                                                | 2–8 Earth days, impact-dependent | Earth-like land/ocean mix. Large seas, significant continents.                        |

Both are habitable. Wild Venus reaches an Earth-like ocean mix only if a Ganymede or Callisto export network serves it; belt-only delivery yields the lower coverage. The Europa path delivers water and spin together in one event. Venus has no deep trench basins, so water spreads widely into abundant shallow-to-moderate seas and broad continental shelves rather than pooling into a Pacific-scale abyss. Different from Earth, not inferior to it.

---

### PHASE 1 — COOLING

_Goal: reduce Venus surface temperature to below ~30°C (CO₂ liquefaction point at high pressure). No other phase can begin until sub-100°C. Must block incoming solar energy._

_Starting temperature varies by Opening Decision:_

- _Wild Venus / Choice A:_ standard 460°C
- _Europa Impact / Choice B:_ ~520–580°C (impact heating redistributed over atmosphere). Phase extended ~20–30yr.

**CHOICE A — Dedicated Shade Mirror**
Segmented foil mirror structure deployed to Sun-Venus L1. Built at Mercury, mass-driver launched. No Dyson output cost. Segments modular — can be modulated later for day/night illumination (see Always Available). Major upfront Mercury component investment.

- Build + deploy: 10–15yr (Mercury throughput limited)
- Cooling to CO₂ rain: ~60–80yr post-deployment

**CHOICE B — Dyson Panel Redeployment**
Redirect fraction of Dyson panels from Mercury orbit to Sun-Venus L1. ~30% output per panel at 0.72 AU. No new hardware; real Dyson output cost. HUD shows output drop + cooling curve. Reversible at any time.

- Available from: Year ~20+
- Cooling to CO₂ rain: ~70–90yr
- Ongoing cost — not a one-time decision

_A and B combinable. Mirror handles base shade; panels accelerate. Additive._

---

**BOOST — Phase 1**

_Vortex Engines_
Atmospheric circulation generators deployed at ~50km altitude. Redistribute trapped surface heat upward, accelerating radiative cooling. Do NOT remove CO₂ — cooling only. Dyson-powered continuous operation. 10–20yr acceleration. Significant Mercury component cost. Can carry into Phase 2 if built here.

---

**EVENT POOL — Phase 1**

_[A] Sulphuric Acid Corrosion (negative)_
Venus's concentrated acid clouds become more reactive as upper atmosphere cools. Acid damages shade mirror positioning satellite network — multiple segments drift off-axis, reducing effective shade coverage. Options: replacement positioning drones from Mercury (component cost, small delay) / accept reduced coverage efficiency (moderate delay) / supplement with Dyson panel shade while mirror is repaired (temporary output cost, maintains timeline).

_[B] Uneven Cooling Hot Spots (negative)_
Panel array gaps leave patches of full solar flux reaching Venus. Massive convective columns form — super-rotation wind amplification. Damages lower-orbit infrastructure if electrochemical platforms deployed early. Hot spots slow cooling unevenly. Options: add shade mirror segments to fill gaps (partial Choice A cost, reduces delay significantly) / accept chaotic early CO₂ rain in patches (extends Phase 2, asymmetric pressure changes) / recluster panels for better uniformity (partial efficiency loss, better coverage).

Colonist note: if cloud settlements are established during Phase 1, cities in hot spot regions experience elevated cooling costs and comfort penalties until phase completes.

_[A/B] Volcanic Outgassing Surge (negative)_
Deep Venus volcanoes, partially destabilised by surface temperature changes, release a surge of CO₂ and SO₂. Counteracts cooling progress in affected atmospheric columns. Options: accelerate shade coverage in those regions (Dyson or Mercury cost) / deploy vortex engines early to push the outgassed material upward (Mercury cost, boots Phase 1 and Phase 2 simultaneously) / accept local setback (moderate phase extension in affected areas).

_[A/B] Unexpected Thermal Stratification (positive)_
A stable cool layer forms at ~65km altitude significantly ahead of schedule. Cloud settlement construction window opens early — first habitable Venus altitude confirmed earlier than projected. No cost. CE trigger: first cloud settlement feasibility confirmed. Early colonisation bonus.

_[A/B] Cooling Cascade Acceleration (positive)_
A feedback loop in upper atmosphere chemistry creates faster-than-modelled radiative cooling. Phase accelerates by 10–15% with no player action required. CE: atmospheric scientists publish revised timeline projections. Colonist mood event.

---

### PHASE 2 — CO₂ REMOVAL

_Goal: remove or sequester liquid/solid CO₂ formed after cooling. ~465 million billion tons total. Target ~0.1–0.3 atm residual. Remaining atmosphere after removal: mostly nitrogen at ~3× Earth's atmospheric pressure. This surplus nitrogen is exportable to Mars (feeds Mars Phase 2 Choice B). Venus does NOT need to import nitrogen._

**CHOICE A — Carbonate Catalyst Seeding** _(Naturalist)_
Ca/Mg compounds mined on Mercury, mass-driver launched to Venus. React with CO₂ forming stable solid carbonates. CO₂ permanently locked in rock. Carbonates can be exported to Mars (rocket fuel / construction material).

- Base timeline: ~70–80yr (chemistry-limited)
- Byproduct: carbonate export UI flag triggers Mars-side CE and small Mars production bonus
- CO₂ permanently locked — no re-release risk

**CHOICE B — Atmospheric Carbon Processing** _(Architect)_
Dyson-powered processing complexes on Venus separate atmospheric CO₂ into managed carbon and oxygen streams. Most carbon is retained, used, or permanently bound on Venus. Bulk atmospheric removal happens on Venus; it is not accomplished by launching the full atmosphere into orbit.

A dedicated **Venus Orbital Volatile Depot** keeps a modest working inventory of exportable CO₂ and transfer hardware. Later, after separation exposes Venus's nitrogen surplus, the depot also stages insulated nitrogen canisters for Mars. Venus retains the nitrogen required for its final atmosphere. Only surplus nitrogen is exported, chiefly to provide Mars with inert atmospheric pressure and a breathing-gas buffer. The depot is a transfer buffer and working inventory, never storage for hundreds of quadrillions of tonnes of removed atmosphere.

For clear recognition at normal orrery zoom, the depot's canonical model always shows eight equal-sized radial canisters: two dark-green CO₂ canisters and six light-green nitrogen canisters. This readable working-depot silhouette is constant even before nitrogen export activates; inventory-stage variation is not persisted or inferred from unrelated progression state.

- Base timeline: ~55–70yr (Dyson-accelerated compression)

_After either choice:_ remaining Venus atmosphere is mostly nitrogen at ~3 bar. Venus exports nitrogen surplus during or after this phase.

---

**BOOSTS — Phase 2**

_Electrochemical Atmosphere Processing_
Unmanned platforms at ~50km altitude. Dyson-powered electrolysis: CO₂ → C + O₂. Carbon precipitates as solid material; O₂ stays in atmosphere, seeding early oxygen content ahead of bio phase. Requires Dyson ~15%+. Mercury platform components + Dyson draw.

_Vortex Engines (continued or new)_
If built in Phase 1, continue. Can be built fresh here. Redistributes heat, accelerates pressure-drop cascade.

---

**EVENT POOL — Phase 2**

_[A] Exothermic Reaction Hot Zones (negative)_
Ca/Mg + CO₂ reactions concentrate in certain geological zones, creating localised surface heat that counteracts cooling progress in those areas. Options: divert seeding away from hot zones (asymmetric removal, different coastline topology later) / targeted Dyson shade boost to hot zones (output cost) / vortex engines to those regions (Mercury cost, targeted fix). Hot zone locations become mineral-rich settlement sites later.

_[B] Working-Inventory Seal Failure (negative)_
A working-inventory batch in one volatile-depot sector suffers seal failures under sustained thermal stress. The local buffer is lost, briefly interrupting transfers without affecting the bulk atmospheric processing on Venus. Options: replace failed working-inventory tanks (Mercury components, small delay) / reroute operations through unaffected depot sectors (maintains transfer rate while the buffer is rebuilt).

_[A/B] Unexpected Subsurface CO₂ Reservoir (negative)_
A large subsurface pocket of CO₂ — trapped during Venus's geological history — ruptures during surface operations. A significant quantity of CO₂ re-enters the atmosphere in one region, locally reversing removal progress. Options: targeted seeding/export to address the pocket (Mercury cost, moderate delay) / isolate and seal the area for later controlled release (no delay, site flagged for future operation) / accept setback (notable phase extension in affected region).

_[A/B] Geological Survey Bonus (positive)_
Automated surface probes working during CO₂ removal discover unusually rich mineral deposits exposed by the receding atmospheric pressure. New resource cache identified on Venus surface. Small permanent bonus to Venus-based manufacturing in later phases. No cost or delay.

_[A/B] Early Nitrogen Separation (positive)_
Atmospheric chemistry separates nitrogen from remaining CO₂ compounds faster than modelled in one high-altitude layer. Nitrogen export to Mars can begin slightly earlier than projected. If Mars Phase 2 Choice B is active: bonus acceleration to Mars nitrogen import rate. Cross-planet positive event.

---

### PHASE 3 — SPIN OUTCOME / COLONISATION INFRASTRUCTURE

_For Choice B: this phase records the rotational result achieved by the earlier impact. No spin decision is made here — it was locked in at Venus Unlock. The phase triggers when cooling is sufficiently advanced for the day-length effects to be felt by colonists and planning infrastructure._

_For Choice A: this phase is when Wild Venus colonisation infrastructure (rail city, terminator zone habitation) first becomes available._

---

**CHOICE A — Wild Venus colonisation**
Accept ~117-day prograde solar day. Terminator zone habitation. Moving rail cities or stationary terminator infrastructure. Sunny side: hot but manageable with shade management. Dark side: frozen. Terminator band: the liveable strip. Day/night orbital mirrors always addable later.

- CEs: Cities of the Terminator, Two-Year Rail Journey, The Light at the Edge

---

**CHOICE B — Europa spin result**
Day length: **2–8 Earth-day solar day (prograde), determined by final impact geometry.** The sun rises in the east. This cycle is within agricultural and circadian norms; orbital mirrors improve comfort but are not required.

Debris halo: Europa's impact left a transient debris halo visible from orbit. Not Saturn-like rings — those form from tidal disruption at the Roche limit. This is a fast-fading rubble cloud. Most material reaccretes on Venus or escapes within **50–100 game years.** Visible in the orrery during early Phase 3, then fades to clear sky. No gameplay impact beyond the visual.

CE: _"The New Day"_ — first full day-night cycle detected at the planned colony latitude. Not yet liveable, but the rhythm exists. Scientists calculate the first sunrise.

---

**EVENT POOL — Phase 3**

_Note: Choice B events are in the Opening Decision / pre-Phase 1 window since the impact happens there. Phase 3 event pool is for Wild Venus path only and for mid-phase colonisation events shared across paths._

_[A] Terminator Storm Surge (negative)_
Atmospheric pressure gradient between hemisphere extremes creates a violent storm front at the terminator band. Temperature differential larger than modelled. Rail city infrastructure (if already established) takes damage. Options: reinforce rail structures (Mercury components) / temporarily reduce colony footprint (lower colonist capacity, no cost) / accept damage (ongoing maintenance cost for that city). Unique to Wild Venus path — the terminator is always a contested environment.

_[A] Microclimate Discovery (positive)_
Atmospheric monitoring finds an unusually stable microclimate in a specific terminator band region — temperature variance lower than average, wind patterns more consistent. Ideal early settlement location. CE: colonists establish first permanent terminator city ahead of schedule. No cost.

_[A/B] Atmospheric Stabilisation Ahead of Schedule (positive)_
Venus's atmosphere, now mostly nitrogen with trace compounds, reaches a stable equilibrium state earlier than projected. Phase transition is cleaner; certain Phase 4 preparation steps can begin earlier. Small bonus to Phase 4 starting conditions regardless of which path was chosen.

---

### PHASE 4 — WATER DELIVERY

_Choice B (impact path): water delivery bundled with the Opening Decision impact, which occurred before Phase 1. This phase applies only to Choice A (Wild Venus) players._

**CHOICE A — Ganymede Export**
High-output, lower-safety permanent network. One commit queues the Ice Extraction Complex, Mass Driver Package, and Dyson Energy Relay at Ganymede. At 40 water units/year, the 1,000-unit target completes in 25 years. Ganymede remains at Jupiter.

**CHOICE B — Callisto Export**
Lower-output, higher-safety permanent network. The same three components are targeted to Callisto. At 25 water units/year, the 1,000-unit target completes in 40 years. Callisto remains at Jupiter.

**CHOICE C — Asteroid Belt Ice Redirects** _(always available)_
Same slider mechanic as Mars Phase 4. C-type asteroids, controlled RNG on water coverage. No life implications. Can supplement export delivery or replace it entirely.

- Base timeline: 70–110yr

---

**EVENT POOL — Phase 4**

_[B] Composition Mismatch (negative)_
Same as Mars Phase 4 equivalent. Some asteroids below projected water content, pushing outcome toward low end of range.

_[A/B] Venus Ocean Chemistry Anomaly (negative)_
Early Venus oceans dissolve surface minerals aggressively — Venus rock is rich in compounds that create acidic, mineral-saturated initial oceans. More extreme than Mars equivalent (Venus's geological history is different). Bio phase starting conditions impacted. Options: deploy mineral buffering compounds (Mercury components, normalises chemistry) / accept restricted pioneer organism palette for bio phase (eventually recovers, but slower bio phase start) / wait for natural buffering (phase extends ~20%). Scientifically: early planetary oceans are typically more chemically aggressive than mature ones.

_[A/B] Continental Formation Surprise (positive)_
Water accumulation reveals a previously submerged continental shelf structure that forms a natural archipelago ahead of schedule. First Venus island chain above water. CE: colonists name the first island. High cultural weight. Premium settlement site identified.

_[A/B] Extraction Depth Discovery (positive)_
Deep mining at the selected Jovian export source reveals unusually pure water ice, raising projected network yield.

---

## VENUS CLOUD SETTLEMENTS

Available from: ~50% of Venus Phase 1 complete (upper atmosphere at ~50km confirmed stable), or earlier if the _Unexpected Thermal Stratification_ positive event fires. Available on all Venus paths — cloud settlements are independent of the Phase 3 spin-up decision.

### Establishment and Cost

Cloud settlements are high-altitude habitat platforms at ~50km altitude. At this elevation Venus provides ~1 atm pressure and ~75°C — tolerable with insulation, near Earth-like in pressure, breathable oxygen partial pressure inside. Each city queued via Mercury build queue: 3 components (structural frame, life support module, power cell). Build time per city: ~8–12yr.

Maximum: 5 cloud settlements. Each provides ~50,000 colonist capacity and +8 RP capacity. Cultural CEs fire over each city's lifetime.

### Buoyancy and the Descent Decision

As CO₂ is removed during Phase 2, atmospheric density at ~50km gradually drops. Cities lose buoyancy over ~30–50yr. Player receives a warning CE when density approaches the critical threshold. At 30% density reduction: an event fires with two outcomes.

- **Ground the city** _(Naturalist)_: lower the city as the atmosphere becomes hospitable, rebuild it as surface habitat using the existing structure. Going with Venus's flow — the atmosphere made it possible, and now the city descends to join the planet it helped build. CE: _"Landing the Settlements"_ — people who spent their entire lives in the sky touching ground for the first time. Colony transitions to surface.
- **Active lift** _(Architect, ongoing)_: Dyson-powered electromagnetic buoyancy sustains the city indefinitely. Cost: 60 GW continuous per city. Fully reversible at any time. CEs: people who refuse to descend, children who have never touched the ground, the city's centennial celebrations. A cluster of floating cities above a terraformed ocean is one of the most striking visual moments in the late game — the player built this, and it exists because they chose to keep it.

Two branches, two tags. The choice is about relationship to Venus: accept what the planet has become, or remain above it on human terms.

### Terminator Rail Cities (Wild Venus / Phase 3 Choice A Only)

Different structure. Ground-level vehicle-cities running on rails along the terminator band at the moving boundary between Venus's hot day side and frozen night side. Available once Wild Venus is committed (Phase 3 Choice A). Requires Mercury-built rail infrastructure components queued via Mercury build queue. Build time: ~20yr.

Stats: ~200,000 colonist capacity, +15 RP capacity. One rail city maximum per playthrough — it is a civilisation-scale engineering project, not a repeatable build.

CEs: _Cities of the Terminator, Two-Year Rail Journey, The Light at the Edge._

**Terminator Rail Failure** (one-time narrative event, fires once): Three outcomes — replace the damaged rail section (Mercury ore cost, city continues) / convert to stationary city at failure site / decommission with heritage CE. Stopping a moving city while the Venus surface is still hostile outside the terminator band is not survivable — decommission is only available after surface conditions elsewhere become tolerable.

**Path A → B pivot** (always available, never locked): Once player adds orbital mirrors post-Phase 3, the terminator city becomes optional. Player can continue / convert to stationary / decommission. CE acknowledges the pivot honestly, not triumphantly: the civilisation built something that worked, and now has the freedom to stop if it chooses.

---

## EUROPA — VENUS IMPACT DETAILS

_Applies to Venus Opening Decision Choice B. Impact occurs before Phase 1 cooling begins._

Europa diameter: 3,122 km (~46% of Mars diameter, ~90% of Earth's Moon).
Europa albedo: 0.67 — 5.5× more reflective than our Moon but Mars receives 43% of Earth's solar flux; net brightness from Venus at similar distances is ~2.4× our Moon.
Water content: ~2× Earth's total ocean volume.

Impact sequence: commitment automatically queues the Anchoring Network, Redirection Array, and Guidance Fleet on Mercury. Each launches to Europa after fabrication. Once all three are operational, the fixed 60-year redirection begins. Europa keeps the planets' prograde heliocentric direction while falling inward, curves toward Venus, and catches it from behind. Guidance targets an off-centre outer-limb strike rather than the planet centre, supplying prograde rotational angular momentum. Impact occurs before Phase 1 cooling begins. The kinetic energy release raises Venus surface temperature by ~60°C above its already-extreme 460°C baseline. This hotter starting point extends Phase 1 on this path versus Wild Venus.

Spin direction: prograde. Result for the single Europa impact: **2–8 Earth-day solar day**, determined by final impact geometry.

Impact delivers: angular momentum (prograde Venus spin-up to a 2–8 Earth-day solar day based on final impact geometry) + water equivalent to fixed 40% global ocean coverage once retained water settles. Some water is lost to space during impact; much remains atmospheric or supercritical during early Phase 1, eventually raining out over the cooling period. Moon destroyed. No Europa sky moon for Venus. Hunt for Life consequence unresolved in-game. Ambiguity intentional — player may never know what was in the ocean. Confirmed or denied only by community discovery or second playthrough.

Debris: impact ejecta creates a transient halo in Venus orbit. Not stable rings — most material reaccretes within 50–100 game years. Visible in orrery during early phases, fading as cooling progresses.

---

## JOVIAN EXPORT NETWORK DETAILS (Ganymede or Callisto)

Europa is not an export source; it remains exclusive to the dedicated Venus impact path. Ganymede and Callisto stay in their native Jupiter orbits. Their Ice Extraction Complex feeds a Mass Driver Package, powered by a Dyson Energy Relay. Authored activation year, destination, extraction rate, delivered water, and target progress persist in the save.

Ganymede provides higher output with lower operating safety inside Jupiter's stronger radiation environment. Callisto provides lower output with higher safety outside the strongest belts. One source cannot serve two destinations.

---

## ALWAYS AVAILABLE OPTIONS

_Not tied to a specific phase. Available once prerequisites met. Implement as separate UI category — "Ongoing Infrastructure."_

**Venus — Day/Night Orbital Mirror Array**
After CO₂ removal (Phase 2) complete: deploy orbital illumination mirrors providing controlled day/night lighting to Venus surface. Creates functional day/night cycle without relying on rotation.

- Prerequisite: Phase 2 complete
- Mercury component cost: significant separate production
- Eliminates terminator zone dependence. Opens full Venus surface.
- Shade mirror interaction: if Phase 1 Choice A (dedicated shade mirror) was built, its segments can be modulated on a rotation — partially contributing to day/night illumination. Reduces new mirror requirement. Player discovers as engineering option.

**Venus — Dyson Shade Adjustment**
Adjust % of Dyson panels at Venus L1 at any time. Slider. Instantly reversible. No Mercury cost. Decisions logged in history book.

**Mars — Magnetic Protection**
Addable at any phase. See Phase 3 Mars. Delay cost: gradual atmospheric loss (~2–5% per 50yr unshielded post-atmospheric completion).

**Mars — Super Greenhouse Gas Factories**
Addable during or after Phase 1. See Phase 1 boost.

**Mars — Phobos Decision**
Mars has two tiny natural moons: Phobos (22 km) and Deimos (13 km). Phobos is slowly spiralling inward — will impact Mars in ~50 million years. Available after Mars Phase 1 complete:

- _Do nothing:_ continues natural. Late-game CE when geologists recalculate updated impact date.
- _Push to stable orbit:_ small Mercury fuel cost. Preserved. CE: "We saved our smallest moon." Naturalist resonance.
- _Mine entirely:_ tiny Mercury production bonus. Gone permanently. No CE chain.

Deimos: stable and small enough to be inconsequential. Remains as is.

**Both — Laser Array Redeployment (Mars Phase 1A → Titan)**
After Mars Phase 1 Choice A complete: queue Titan deployment package via Mercury mass driver. Redirects existing Mars orbital laser arrays to Saturn orbit. Powers Titan nitrogen extraction faster. Requires Dyson ~15–20% for long-range beaming. No new Mercury construction — routing decision only. Reduces Mars Phase 2 Choice A timeline by ~10–20yr.

**Both — Geothermal Drilling Network**
Unlocked by Deep Core Reading event (Mars Phase 3 positive event). Deep boreholes release residual geothermal heat + subsurface volatiles. Slow continuous contribution to atmospheric building (~5–10% of total atmospheric pressure goal over centuries). Secondary benefit: reveals subsurface geology. Fossil discovery mechanic connection.

---

## CROSS-PLANET RESOURCE FLOWS

| Resource                    | From                             | To                                           | Triggered by                                                              |
| --------------------------- | -------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------- |
| Nitrogen surplus            | Venus Phase 2 (either choice)    | Mars Phase 2 Choice B                        | Venus in CO₂ removal; player synchronises                                 |
| Carbonate byproduct         | Venus Phase 2A                   | Mars rocket fuel / construction              | Choice A commit → player routes                                           |
| Working-inventory CO₂       | Venus Phase 2B processing        | Mars atmospheric supplement / propellant     | Player routes a modest buffer from the orbital volatile depot             |
| Surplus nitrogen            | Venus Phase 2 separation         | Mars Phase 2 Choice B                        | Venus retains its final-atmosphere share; depot stages only the surplus   |
| Titan nitrogen              | Titan in-place strip             | Mars Phase 2 Choice A                        | Choice A commitment                                                       |
| Europa water + spin         | Europa crash                     | Venus Opening Decision B + Phase 4 (bundled) | 60 years after all three Europa redirection components become operational |
| Ganymede/Callisto water     | Permanent Jupiter export network | Mars Phase 4A/B or Venus Phase 4A/B          | Phase 4 choice activation                                                 |
| Laser arrays                | Mars Phase 1A                    | Titan nitrogen extraction speed              | After Phase 1A complete                                                   |
| Electrochemical O₂          | Venus Phase 2 boost              | Early Venus atmospheric O₂ seeding           | Boost active during Phase 2                                               |
| Carbonate hot zone minerals | Venus Phase 2A event             | Venus late-phase settlement bonus            | Hot zone event resolves                                                   |

---

## IRREVERSIBLES

| Action                              | Locked | Consequence                                                               |
| ----------------------------------- | ------ | ------------------------------------------------------------------------- |
| Europa crash commit — Venus         | Yes    | Moon destroyed. Hunt for Life unresolvable. Spin-up + water delivered.    |
| Ganymede/Callisto export assignment | Yes    | Source remains at Jupiter and cannot be assigned to a second destination. |
| Titan nitrogen strip                | Yes    | Titan atmosphere permanently removed. Titan terraforming locked forever.  |
| Mars polar detonations              | Yes    | 100–150yr polar lockout. Fallout CE chain.                                |
| CO₂ carbonate seeding (ongoing)     | Soft   | Carbonates stable; cannot recover CO₂. Rate can be slowed or stopped.     |
| Phobos mined                        | Yes    | Gone permanently.                                                         |

---

## PATH LOCKING

No warming path, CO₂ method, spin choice, or moon choice locks out later infrastructure. Wild Venus player can add orbital mirrors. Nuclear Mars player can add magnetic shielding. Mirror array Mars player can add laser infrastructure for Titan redeployment. Physical acts are final. Infrastructure is not.

---

## PER ASPERA NOTE

Mars in ~140 Earth years in Per Aspera (~75 Mars years; the "100 Mars years" figure is likely slower difficulty — 1 Mars year = 1.88 Earth years). Methods scientifically valid: PFC super greenhouse gases, orbital magnetic shield, large-scale atmospheric processors. Speed assumes massive on-planet industrial scale; bootstrapping problem handwaved. Validates Helioscape's 60–90yr Mars atmospheric phase timelines as defensible. Helioscape's advantage: grounds why that industrial scale exists (Dyson swarm + Mercury factory planet) rather than assuming it.

---

## PLUTO DECISION

### Post-V1 content. Optional. Outer ring. Requires Fusion Drive.

**Overview**

Pluto was the ninth planet for 76 years. Demoted to dwarf planet in 2006. Largely forgotten in the outer solar system. New Horizons (2015) revealed it is genuinely beautiful: nitrogen ice plains, water ice mountains, and Tombaugh Regio — a vast heart-shaped region of lighter ice on its surface. Beloved again, then set aside again.

This decision asks the player: does Pluto belong where it is, or does it belong with us?

No resource justification exists. This is purely a civilisational statement.

**Pluto & Charon — Facts**

|                 | Pluto                                             | Charon                                                |
| --------------- | ------------------------------------------------- | ----------------------------------------------------- |
| Diameter        | 2,377 km                                          | 1,212 km                                              |
| Composition     | ~70% rock, 30% ice (nitrogen, methane, water ice) | ~55% rock, 45% water ice                              |
| Notable feature | Tombaugh Regio (heart-shaped nitrogen ice plain)  | Mordor Macula (dark reddish north pole), deep canyons |
| Relationship    | Mutually tidally locked with Charon               | Always faces Pluto                                    |

Pluto and Charon orbit a shared barycentre between them in empty space — a binary dwarf planet system. They rotate and orbit in sync every ~6.4 Earth days. Moving one means moving both.

**The Choice**

_NATURALIST — Leave Pluto_
Pluto stays in the outer solar system. The solar system as it is. Some things should not be moved. Observatory CE chain: scientists study Pluto from afar, name its features, write about what it meant to the people who grew up calling it a planet.

CE tone: _"We decided some things are more beautiful from a distance."_

_ARCHITECT — Move Pluto to Venus_
Pluto and Charon redirected via gravity assist from 39 AU toward Venus. Arrive as a binary pair — two bodies orbiting each other as they orbit Venus. Venus, the planet no one wanted, receives the moon no one counted.

CE tone: _"Welcome back, Pluto."_

**Engineering**

Distance: ~39 AU. Ten times further than Jupiter. No resource value justifies the energy cost. Dyson-era project only — requires mature Fusion Drive and high Dyson capacity. Total timeline from commit to Venus arrival: 50–100yr. No Mercury production queue item — drawn from general Dyson output reserve.

**Arrival at Venus**

When Pluto and Charon settle into Venus orbit (~400,000 km), Tombaugh Regio faces Venus at arrival by narrative convention. From Venus's surface: Pluto appears as ~0.34° disc (slightly smaller than our Moon from Earth). Surface markings visible. Heart shape distinguishable as lighter region. Charon visible alongside as a separate body. Over each ~6.4-day period, Charon swings from one side of Pluto to the other — two objects visibly orbiting each other.

Venus has never had a natural moon in its history. This is unprecedented.

**Heart Day — The Holiday**

Pluto's ~6.4-day rotation means Tombaugh Regio cycles into view facing Venus regularly throughout the year. Culturally, only the annual anniversary of Pluto's arrival is observed as Heart Day — the specific date on Venus's orbital calendar when Pluto arrived. The holiday lasts 6 days (one full Pluto rotation, from heart-facing-Venus to heart-rotating-away). The other times the heart cycles into view throughout the year are ordinary days — Venusians may glance up, but they are not celebrated.

Heart Day comes once per Venus year (224.7 Earth days). 6-day duration. Observed planet-wide. Quiet, reflective, celebratory in a low-key way. People look up. The debate about whether moving Pluto was right resurfaces every Heart Day and is never resolved. That is intentional.

**CE Chain — Architect Path**

- _CE 1 — Arrival: "Welcome back, Pluto."_ Quiet narrator. A scientist's log or a child asking why the new moon has a heart, and someone trying to explain what Pluto used to be. Bittersweet, warm. No triumph. Just arrival.
- _CE 2 — First Heart Day._ The heart faces Venus for the first time as a cultural event. Colonists who weren't alive when Pluto arrived see it together.
- _CE 3 — The Old Debate (recurring, every ~10 Venus years)._ Culture event revisiting whether moving Pluto was right. Naturalist and Architect perspectives. No resolution. No player choice required.
- _CE 4 — Charon's Canyons._ First surface mapping of Charon. Canyon network larger and deeper than expected. Charon becomes a permanent research destination.
- _CE 5 — A Venusian Name (~50yr after arrival)._ Cultural movement proposes Venusian names for Pluto and Charon. Names given by the culture, not chosen by player. Venus has absorbed Pluto into its own identity. Pluto is no longer the solar system's forgotten body.

**CE Chain — Naturalist Path**

- _CE 1 — The Observatory._ After Venus terraforming complete: a Venusian observatory points outward. Tombaugh Regio visible as a faint marking with advanced optics.
- _CE 2 — The Choice We Made._ A philosopher's reflection on leaving Pluto where it was. Not regret — consideration. A legacy of restraint.

**Notes**

- No resource value. Do not add one retroactively.
- Heart Day is Venus-specific. Mars has no equivalent. This is one of the things that makes Venus culturally distinct from Mars — its own calendar, its own sky, its own story.
- Naturalist tag: respecting what exists. Architect tag: reshaping what exists. Neither is superior. Both are sincere.

_"The planet no one wanted, and the moon no one counted."_

---

_Science basis: Kurzgesagt Mars + Venus transcripts. Zubrin "The Case for Mars." Fogg "Terraforming: Engineering Planetary Environments." NASA Jim Green L1 magnetosphere proposal (2017). NASA Europa/Ganymede/Callisto fact sheets. NASA New Horizons Pluto mission data. Nature Astronomy 2018 CO₂ inventory study. Per Aspera (Tlön Industries / Raw Fury). Bio phases handled in separate sub-GDD._
