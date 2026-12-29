# Plan 10 — Future research projects: scope gates only

**Not an implementation plan.** Each project below needs its own approved cost/work model,
durable states, real payoff and focused plan. Do not add active research nodes, fake completed
projects, discretionary extra prerequisites or UI promising a funded action that does not exist.
See the [civilisation-scale catalogue](../../../Research/research-tree-and-gameplay-proposal.md#g-civilisation-scale-projects).

## Project order and questions

1. **Commissioned He-3 supply.** Scope one funded Jupiter/Saturn extraction operation, location
   and equipment package, fabrication/transit, commissioning and the authoritative availability
   flag. An outpost isn't extraction; research isn't supply. Preserve D-T reactors and Drives,
   no new resource counter or depletion by default. Commissioned He-3 gates resort/seed-ship
   construction, not their design research or any existing outpost.
2. **Solar Gravitational Lens.** Scope funded deployment, first light, authored target
   characterization and how that target record feeds seed-ship selection. No target on
   research completion. Wider astronomical observations may reveal the incoming object after
   an engine programme begins; the lens is not an all-sky scanner or a prerequisite for
   initial engine research.
3. **Stellar Engine.** Scope staged paid construction and actual programme initiation.
   Engineering requires Fusion Drives, Molecular Fabrication and Type II. Initiated means
   research complete **and** construction started; it is neither fully commissioned nor a
   simultaneous research slot. No threat gate and no orbital fabrication facility without a
   separately justified role.
4. **Seed ships and Statite Resort.** Scope separate packages and verification. Both need
   real applied Autonomous Closed-Loop Habitats/Active Radiation Shielding and commissioned
   He-3 equipment. Seed Ship Programme research needs a lens-characterized destination;
   Near-Sun Habitat Engineering research needs the initiated engine programme. Both need
   Type II; use the catalogue's distinct knowledge prerequisites. The resort also needs
   separate thermal/support equipment and a visible, inspectable location.
   Replace the deferred seed-ship milestone in
   [KardashevService](../../../../src/app/core/systems/kardashev.service.ts) only on a persisted
   real launch, which is not Type III.

## Separate optional work

- **Civilisation overview:** can be planned independently as read-only once the achievement
  owners and Barrow mappings are approved. Use true achieved dates from owner state; add them
  at future authoritative completions where missing, not guessed dates. Kardashev still uses
  authored energy milestones and Type II at complete Dyson coverage. No score/currency for
  Barrow or implied matter transmutation from He-3 use.
- **Composer, extra launch capacity and starlifting:** composer refinements need a separate
  pass (base palette already solves required phases; no retroactive result changes). Additional
  mass-driver balance needs verification of current placement limits and additive throughput,
  not a technology gate or a promised third driver. No starlifting implementation in this
  programme.

To start a later project, first identify its payer/quote, fabrication/transport owner, exact
save fields, activation facts, and a real-catalogue test from knowledge to funded order to
actual result. Scope assets and balance per project, not by reusing another project's budget.
