# Additional Gameplay Changes

Approved discussion follow-ups, recorded 29 December 2026. These supplement the
[reconciled research proposal](research-tree-and-gameplay-proposal.md). This document owns
settler dispatch and shipment presentation; the proposal owns research decisions and numbers.
Design approval is not implementation approval; no runtime behavior is changed by this record.

## Orrery shipment icons

Distinguish shipments by their actual cargo, not only their origin or propulsion:

| Shipment | Icon |
|---|---|
| Food imports | Food |
| Water deliveries, including ice blocks and icy asteroids used to add planetary water | Ice |
| Settler flights | Person / avatar |
| Mercury component deliveries | Component |
| Mercury Dyson-panel launches | Panel |

Cargo identity and propulsion are separate: a fusion settler flight still uses the person
icon. Do not label Minerals or Components imports as Food simply because they depart Earth.
The five icon categories are approved; asset artwork and any mixed-cargo presentation remain
to define. No individual ship or cargo-management interface is added.

Icons identify existing traffic; they do not create the missing recurring import traffic.
Routine supply representation needs the separate schedule below.

## Automatic imports and recurring supply traffic

- Keep the annual colony economy authoritative: local production and reserves satisfy demand
  first, then automatic funded imports cover deficits. Retain existing Mercury-material invoices
  and explicit unfunded demand; do not add an Earth Food inventory.
- Depict the funded routine supply service with an aggregated convoy every **five game years
  per importing destination**. This is visual cadence, not five-year economic settlement.
- Offset the Mars and Venus routine departure schedules by **at least one game year**.
  At two real seconds per game year, five years is ten seconds and the minimum offset is two
  seconds. These real-time equivalents change with game speed and pause state.
- Represent actual funded imports in the covered period, not hypothetical supply when an invoice
  is unfunded. Self-sufficient destinations need no new routine supply departures; already
  departed convoys finish their depicted journeys.
- Departure cadence and travel duration are separate. The five-year interval does not authorize
  a new cargo transit duration or a chemical-window rule change.
- Visual convoy arrivals never debit resources again, credit imports again or gate consumption.
  Imports remain annual; no five-year stockpile, delayed-delivery, starvation or logistics loop
  is introduced to make the orrery livelier.
- The route offset applies to recurring supply traffic, not player-confirmed settler departures
  or actual Mercury deliveries. Do not delay those flights merely to separate their icons.
- Use simulation chronology for recurring traffic, so pause, speed changes, catch-up and save/load
  do not create duplicate departures or reroll the route offset. Exact phase anchoring and cargo
  aggregation remain implementation details to define later.

## Fusion settler departures

For a ready destination, confirming a funded settler order with Fusion Drives available
launches the flight immediately, with eligibility, capacity and affordability validated at
departure. Remove the separate post-confirmation fusion-launch click. No chemical-window wait
remains; passengers become destination residents only on arrival.

For an unfinished cloud settlement, confirmation reserves its passengers on Earth. Once all
required infrastructure is ready, automatically dispatch the funded fusion flight without a
second player action. Revalidate funding and destination eligibility; an invalid or unaffordable
departure must remain pending with a visible reason, not create an unpaid flight.

Automatic departure does not mean choosing passenger allocations for the player. Before fusion,
retain the existing funded chemical-window departure behavior.

## Separate protection research

The [research catalogue](research-tree-and-gameplay-proposal.md#b-mercury-engineering) owns
Mercury Industrial Hardening and Dyson Panel Hardening. The
[civilisation-scale catalogue](research-tree-and-gameplay-proposal.md#g-civilisation-scale-projects)
owns Active Radiation Shielding's either-project prerequisite. Existing dedicated maintenance
capacity remains separate from ordinary production; research completion does not install protection.

## Other approved proposal corrections

Overdrive, renewables/fusion, colony improvements, fabrication prices and the He-3/engine
conditions are reconciled in the [research proposal](research-tree-and-gameplay-proposal.md).
Do not keep a second numerical specification here. See [planning handoff](planning-handoff.md)
for source entry points and unresolved slice decisions.

## Source context

- [Research proposal](research-tree-and-gameplay-proposal.md): earlier catalogue and scope.
- [Infrastructure health](../GDD/economy-logistics.md#infrastructure-health): existing damage and
  installation design; this follow-up revises the shared research node, not its work machinery.
- [Current settler controls](../../src/app/features/planet-panel/colonization/settler-transport.component.html):
  reservations and the separate fusion-launch action that the approved behavior will replace.
- [Annual imports](../../src/app/core/systems/colonization/colonization-annual-economy.ts):
  authoritative economic settlement; recurring icon traffic must not settle it a second time.
- [Shipment scheduler](../../src/app/core/systems/orrery-shipment-scheduler.ts): current rendering
  uses persisted settler flights for Earth cargo; recurring imports are a separate future addition.