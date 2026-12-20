# Plan 13 — Venus, moon water and discoveries

## Status and scope

POC implementation and automated verification are complete. Final maps, artwork, science content,
manual playtesting and hardware checks remain open.
Use root-owned state, authored JSON, coordinated chronology, and the exact current save schema.
Do not add save migrations or compatibility defaults.

Europa export, shared controlled water, outposts and discoveries, all three moon impacts, ocean
geography and Terminator propulsion are implemented. Flood-safety checks retain paid unsafe
deliveries and pause unsafe exports.
Phase-aware dry and underwater traits use provisional, replaceable POC tuning; live economy,
milestones, debug controls and marker tiers read current ocean state.

The focused marker regression verifies that changing ocean coverage changes the displayed settlement
tier when underwater Habitability differs from the dry value.

Europa and Enceladus now have provisional separately funded outpost catalogs, moon-specific
construction and save identities, and discovery scheduling. Europa's contaminated discovery records
the acknowledgement year and schedules confirmation five years later. Annual settlement, exact-save
hydration and the five-year confirmation have automated coverage. Automated outpost-order checks
confirm Europa stays available after Callisto or Ganymede is committed or destroyed. Live modal
review remains on the playtest checklist.

Europa's obsolete generic `mercuryComponents` charge was removed in favor of three named,
funded hardware packages. All three impact choices commit the scaled complete project price;
tests exercise actual Mercury fabrication and delivery for each moon, including save/load.

The latest full automated check passed 558 files / 4,392 tests. The production build passed with
the existing 66-byte settlement-detail stylesheet budget warning; test output included jsdom canvas
warnings. Water arriving at its cap is tested not to advance an unrelated phase; controlled caps
account for existing ocean coverage and preserve baseline reveal when committed. Export activation
revalidates selected-moon impact commitment and remaining capacity. Tests include real Mercury
delivery for all three moons. Browser sampling checked 208 tier/region anchors and 1,872 pixels;
364 intermediate reveal comparisons match gameplay. The full visual playtest and actual eight-slot
graphics-device check remain open.

## Venus impact and exports

- Offer Wild Venus and irreversible Europa, Callisto and Ganymede impact choices in cost order,
  with no preselection. Give each an equivalent confirmation and a qualitative uncertainty about
  potential life. Roll and save ocean coverage and solar day once at commitment.
- Provisional Europa: 40–45% ocean, 2–8 Earth-day solar day, 60-year transfer, +60°C heating,
  and 20 extra cooling years. Callisto: 45–60%, 2–6 days, 65 years, +90°C, 35 extra years.
  Ganymede: 60–75%, 1–4 days, 70 years, +120°C, 50 extra years. These are playtest tuning,
  not scientific predictions. Heating and duration must affect actual progression.
- Preserve Europa's authorization and three Mercury packages; scale complete Callisto and Ganymede
  project prices to 1.5× and 2×, respectively. Sum each resource before rounding once. Display
  and atomically fund the complete price; start transit after all paid components arrive.
- A committed or active export excludes impact; an impact commitment, transit or destruction
  excludes new exports and outposts. Revalidate atomically. The two surviving moons remain usable.
- Add Europa to existing Ganymede/Callisto exports to Mars and Wild Venus. Warn equally that
  harvesting could threaten possible life or compromise evidence. No Venus water imports after
  impact. Mars remains independently eligible.
- At first controlled import to each planet, sample and persist a 48–52% whole-number cap.
  Asteroid and moon water share that cap, including transit reservations; enforce it in quoting,
  ordering, delivery and phase completion without overcharging, silent loss or reducing impact water.
  Explicitly account for natural baseline water and show remaining capacity and source conflicts.

## Oceans and geography

- Author region heights as whole-number bands; at a selected 40/50/60/70% ocean tier use water
  band 4/5/6/7. Below is underwater, equal is coastal, above is land. Pick nearest artwork tier,
  with ties down: 45→40, 55→50, 65→60, 52→50. Preserve actual percentages separately.
- Use independently authored 1024×512 placeholder ocean layers per planet and tier. Ocean art
  crosses region boundaries; do not clip it. One derived geography read must drive traits,
  coastline, local water, production, founding and visuals.
- Impact reveals the complete selected layer. Gradual Mars and Venus imports reveal the final
  50% layer from ten distinct editable POC growth points per planet, with individual start
  progress and growth rates. Derive progress from delivered water and the saved cap, not frame
  time; handle the existing baseline, seam, poles and full coverage without a jump.
- Keep occupied sites safe. Only permit new surface/coastal settlements at authored dry sites
  safe through the maximum reachable tier, including a 52% cap and queued water. A coastal region
  may contain dry land. Local water and submerged-site eligibility must match progressive reveal.
- Reuse one active water sampler and bounded uniforms; preserve eight-slot fallback, lighting,
  texture disposal and RAF snapshot rules. Track final art and geography for replacement.

## Terminator propulsion

- Three units; sample a first failure 100–200 game years after commissioning and each subsequent
  failure 100–200 years after completed repair. One failed unit never stops movement or harms
  residents. No overlapping failure while repair is pending and no routine upkeep.
- Every failure opens a non-pausing culture modal. Queue other modals until it closes. If a
  mandatory terraforming decision becomes due meanwhile, pause at that boundary, keep propulsion
  on top, then show the decision; preserve independent pause reasons.
- Allow an unaffordable order: debit unreserved whole resources, record remaining debt by resource,
  and use new refined resources to fund debt before discretionary spending. Protect already-paid
  orders. Automatically enqueue exactly one repair when funded, then use real fabrication, launch
  and arrival. Preserve balances, debt and ledger conservation through catch-up and save/load.
- Repair costs 100 common ore / 40 rare metals / 10 polar volatiles and four fabrication years.
  First failure unlocks robust-propulsion research, provisionally 25 years. After research, an
  upgrade costs 300 / 120 / 30 and six fabrication years; delivery upgrades all three units,
  repairs a current failure and permanently ends failures.
- After research, offer repair or upgrade in the failure modal and upgrade in city detail.
  Already-ordered repairs finish before a separate upgrade; never forgive debt, discard payment
  or duplicate orders. Show failure, costs, debt, funding and delivery status persistently.

## Outposts and findings

- Add separately funded, actual Europa and Enceladus outposts and a separate Mars fossil-search
  site. Existing Jupiter/Saturn orbital sites are not moon sites. Harvesting is not an outpost.
  Preserve unlocks and 100-resident support rules. Moon packages cost 300 / 450 / 110 and take
  12 fabrication years, then 5/7 years transit; Mars fossil package costs 120 / 180 / 40 and
  six fabrication years. Exclude committed or destroyed Europa; Enceladus stays independent.
- Each finding independently samples and saves an integer offset from −5 to +5 years at
  commissioning. Initial base delays: Mars 35, Venus 50, Jupiter/Europa 60, Saturn/Enceladus 75,
  Uranus 85, Neptune 95. Retain separately authored later bases and validate their ordering across
  all possible offsets. No outpost means no outpost discoveries.
- Mars finds ancient fossils, not living organisms. Europa and Enceladus have independent native
  life discoveries. Unharvested Europa gives a direct finding; if harvested before discovery, show
  uncertain contamination first, then schedule independent confirmation exactly five game years
  after acknowledgment. Do not imply automatic ecosystem destruction or unsupported certainty.
- Integrate persistent findings with Hunt for Life, existing culture queues and real Mercury
  delivery. Ensure exactly-once events and stable results through delayed acknowledgment,
  catch-up, stale actions and save/load.

## Implementation and verification

Extend moon, terraforming, region, outpost, Terminator, culture and save contracts and strict
validators; preserve actual target identities. Implement atomic state mutations and chronological
Mercury transactions before wiring thin UI, renderers, data and clearly marked placeholders.
Update owning GDD and decision records, domain maps, TODO and playtest checklist only as verified.

Focused tests must cover all choice and conflict permutations, commitment-time randomness, paid
delivery, cooling, shared cap and reservations, region bands and reveal, safe sites, render
cleanup, failure/modal priority and independent pause reasons, debt conservation and exactly-once
repair/upgrade, outpost identities and variable finding order, and contamination acknowledgment.
Include catch-up and save/load throughout. Then run the full Vitest suite and production build
separately. Record visual playtest and hardware limitations without claiming they passed.
