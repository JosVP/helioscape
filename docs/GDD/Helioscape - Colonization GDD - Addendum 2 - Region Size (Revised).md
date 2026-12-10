# Helioscape -- Colonization GDD Addendum 2

## Region Size and Settlement Scale

*Design-only addendum to Colonization GDD Version 6.*

**Status:** Design direction agreed. Numerical values identified as
provisional must be validated through playtesting.

This addendum clarifies how the geographical size of an authored region
affects ordinary settlement scale. It supplements Version 6; it does not
replace the existing settlement roles, regional characteristics,
development tiers, economy or two-step settlement reach rule.

## 1. Core principle: quality and scale are different

The three existing regional characteristics remain unchanged:

-   **Minerals** --- raw material potential.
-   **Fertility** --- agricultural suitability and food-production
    potential.
-   **Habitability** --- suitability for housing, population and
    settlement growth.

These characteristics describe regional **quality**. Region size
describes geographical **scale**.

Region size is not a fourth star rating, a new resource, a settlement
focus or a manually assigned score. It is derived automatically from the
actual area of the authored region polygon, measured on the planet's
spherical surface rather than from its apparent area on a flat map.

A small region with five-star Fertility is just as fertile as a large
region with five-star Fertility. The larger region can support a greater
settlement scale; it is not more fertile.

## 2. How size and characteristics affect settlements

Region size influences the potential population scale of all three
ordinary settlement focuses. **Habitability determines the settlement's
soft population capacity, regardless of its focus.** The characteristic
matching the settlement's focus determines its role productivity.

  -----------------------------------------------------------------------
  Regional factor                     Gameplay effect
  ----------------------------------- -----------------------------------
  Region area                         Modifies the settlement's soft
                                      population capacity

  Habitability                        Determines the underlying soft
                                      population capacity for every
                                      ordinary settlement focus

  Fertility                           Determines Agricultural Hub
                                      food-production suitability

  Minerals                            Determines Mining Facility
                                      mineral-production suitability

  City focus                          Produces Components according to
                                      the existing City production rules;
                                      Habitability still determines
                                      settlement scale
  -----------------------------------------------------------------------

This deliberately separates the ability to support a large population
from the productivity of a particular role.

For example, a region with five-star Fertility and one-star Habitability
can be exceptionally suitable for agriculture, but it cannot support the
same population scale as a highly habitable region. Its Agricultural Hub
can be highly productive for its size, but it remains a relatively small
settlement.

Conversely, a large, highly habitable region with low Fertility can
support a large Agricultural Hub, but its food productivity remains
poor.

A settlement's role productivity must continue to use the existing
matching-characteristic and development-tier rules. **Do not apply the
region-size multiplier directly to per-resident output.** A larger
region can produce more in total because it can support more residents,
not because each resident becomes more productive simply due to area.

## 3. Soft population capacity and area scaling

Version 6 already defines an initial soft-capacity baseline of **0.75
million residents per Habitability star**. Region size modifies this
existing baseline.

The proposed area relationship is:

**Area multiplier = square root of (region area ÷ reference area)**

The multiplier is provisionally clamped between **0.7 and 1.5**.

**Soft population capacity = 750,000 × Habitability stars × area
multiplier**

These numbers and the precise formula are **provisional balancing
values**, not final commitments. They are a concrete starting point for
playtesting and should not be silently treated as immutable design
facts.

The square-root relationship deliberately compresses the influence of
area. A region four times the reference area receives twice the area
multiplier, not four times. The clamp prevents unusually small or large
authored regions from producing extreme settlement scales.

The existing development-tier thresholds continue to be measured against
the settlement's soft population capacity. Version 6's initial
thresholds remain the starting point:

-   Established: 15% of soft capacity.
-   Developed: 40% of soft capacity.
-   Highly Developed: 75% of soft capacity.

Pioneer remains the starting tier. These thresholds are existing Version
6 tuning values and remain subject to the same balancing process.

**Soft capacity is not a hard population cap.** It is the reference
scale used for growth and tier progression. Growth becomes progressively
less attractive beyond the soft capacity; it does not stop at a fixed
population number.

Use one area-compression relationship: the square-root multiplier
modifies soft capacity. Do not add a second size-based
diminishing-returns multiplier to output or growth on top of it.
Existing development-tier growth costs and the existing population-based
economy continue to apply.

## 4. Investment and economic consequences

Region size does **not** add a separate founding surcharge, per-resident
cost multiplier or special upkeep cost.

The economic trade-off comes from the existing population and settlement
systems:

-   A larger region has a higher soft population capacity.
-   Because development tiers are reached at percentages of soft
    capacity, a larger region generally requires more residents to reach
    the same tier.
-   Those additional settlers and the facilities needed to support them
    require the resources already defined by the founding and expansion
    economy.
-   A larger population also increases annual consumption of Food,
    Minerals and Components under the existing planetary economy.
-   A smaller region can reach the same percentage-based development
    threshold with fewer residents and less cumulative expansion
    investment, but it has a lower long-term soft capacity.

Do not make large regions more expensive merely because they are large.
Do not add a second size-based cost penalty: that would double-count the
investment implied by the larger population needed to develop them.

The existing development-tier growth-cost progression remains in effect.
Region size does not introduce another growth-cost multiplier.

## 5. Planet and environment normalisation

Raw area must not be compared directly across planets. Venus is
substantially larger than Mars, so using one universal area scale would
unintentionally give Venus settlements a different size balance.

For each relevant region group, compare a region's spherical area
against the **median area of that group**. The median is the reference
area used in the area multiplier.

Use these comparison groups:

-   **Mars:** all authored ordinary surface regions on Mars.
-   **Venus surface/coastal:** all authored ordinary surface and coastal
    regions on Venus.
-   **Venus underwater:** Venus underwater regions, using their own
    separate median reference area.

This separate underwater reference prevents the much larger geographical
extent of ocean regions from overwhelming the scale of ordinary land and
coastal regions. Underwater regions still receive size variation
relative to other underwater regions.

Cloud-city sites and the Terminator city are special authored settlement
environments, not ordinary polygon regions. They do not use this
region-area formula.

Area is measured on the spherical planetary surface. The apparent size
of a polygon in an equirectangular or other flat projection must not be
used as its gameplay area.

## 6. Region size categories and player-facing information

The region panel continues to show only the three existing star-rated
characteristics: Minerals, Fertility and Habitability. Do not add a
fourth star row or a size score.

For quick comparison, regions may also be labelled **Small**, **Medium**
or **Large**. These labels are descriptive categories derived from the
relative area distribution, not manually assigned ratings.

Use terciles of the relevant comparison group to establish the
categories:

-   Small: lower third by area.
-   Medium: middle third by area.
-   Large: upper third by area.

Apply the same comparison groups described in section 5. This keeps the
labels meaningful within each planet/environment group and avoids
comparing raw Mars, Venus surface and Venus underwater areas as if they
were equivalent.

The region panel should also show an estimated settlement scale, for
example:

**Estimated settlement scale: \~2.1 million residents**

This is the region's current estimated soft population capacity for the
selected settlement focus, based on its current Habitability and area.
It is an informative projection, not a hard population cap. If the
interface also presents projected terraforming characteristics, the
estimated scale may update for the projected Habitability value.

The player should not need to calculate the area multiplier or infer the
resulting settlement scale from the stars.

## 7. Adjacency and expansion reach

The existing two-adjacency-step rule remains unchanged:

-   The first ordinary surface settlement may be founded in any eligible
    region.
-   Every subsequent ordinary surface settlement must be within two
    region-adjacency steps of at least one existing ordinary surface
    settlement.
-   The intermediate region does not need to contain a settlement.
-   Unreachable regions remain inspectable, but founding there is
    disabled until they become reachable.

Region size does not directly add or remove adjacency steps, and the
game must not grant an explicit reach bonus based on area.

However, **accept the natural geographical hub effect**: a larger region
may share borders with more neighbouring regions. Its actual polygon
boundaries therefore may give it more adjacent regions and, as a
consequence, more regions within two steps. This is an emergent property
of the authored geography, not a separate size bonus.

Do not artificially restrict a large region's neighbour list merely to
remove this effect. Adjacency should continue to reflect the actual
authored geographical borders and the existing region graph.

## 8. Scope boundaries

This addendum does not change:

-   The three regional characteristics or their meanings.
-   The three ordinary settlement focuses or the separate Research
    Outpost type.
-   Primary and secondary focus rules.
-   Development-tier names or their existing progression.
-   The shared planetary economy, resource reserves, imports or
    production rules.
-   The two-step settlement reach rule.
-   Venus cloud-city or Terminator-city special-site rules.
-   The distinction between ordinary regional settlements and special
    authored settlement environments.

Do not introduce a fourth regional characteristic, a fourth star rating,
a new resource, a separate size-based cost system, hard population caps,
direct size-based per-resident production bonuses, manual adjacency
restrictions or detailed facility-placement simulation.

## 9. Initial playtesting priorities

Start by testing these questions on the actual authored Mars and Venus
maps:

1.  **Scale:** Does the area multiplier create a noticeable but
    restrained difference between small and large regions?
2.  **Choice:** Do small regions with excellent matching characteristics
    remain useful choices, rather than becoming inferior to large
    regions in every situation?
3.  **Habitability interaction:** Does using Habitability for the soft
    population capacity across all focuses produce understandable
    outcomes, including highly fertile but low-Habitability agricultural
    regions?
4.  **Investment:** Does percentage-based tier progression make larger
    settlements require meaningfully more cumulative settlers and
    resources without a separate size surcharge?
5.  **Planet/environment balance:** Do the separate Venus
    surface/coastal and underwater reference groups prevent underwater
    regions from dominating settlement scale?
6.  **Adjacency:** Does the natural hub effect of regions with many
    neighbours create interesting expansion choices without making the
    two-step rule feel arbitrary?
7.  **UI clarity:** Do the Small/Medium/Large labels and estimated
    settlement scale help players understand the difference between
    regional quality and settlement scale?

Treat the proposed square-root multiplier, clamp,
750,000-per-Habitability-star baseline and existing tier thresholds as
initial balancing values. Validate them in playtests before considering
them final.
