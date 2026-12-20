import marsHeaderJson from '../../../../public/data/colonization/mars.json';
import easternJson from '../../../../public/data/colonization/mars-regions/eastern-highlands.json';
import northernJson from '../../../../public/data/colonization/mars-regions/northern-plains.json';
import southernJson from '../../../../public/data/colonization/mars-regions/southern-basins.json';
import westernJson from '../../../../public/data/colonization/mars-regions/western-highlands.json';
import provisionalOneJson from '../../../../public/data/ai/colonization/mars-regions/provisional-sectors-1.json';
import provisionalTwoJson from '../../../../public/data/ai/colonization/mars-regions/provisional-sectors-2.json';
import provisionalThreeJson from '../../../../public/data/ai/colonization/mars-regions/provisional-sectors-3.json';
import venusHeaderJson from '../../../../public/data/colonization/venus.json';
import venusHighlandsJson from '../../../../public/data/colonization/venus-regions/highlands.json';
import venusOceanBasinsJson from '../../../../public/data/colonization/venus-regions/ocean-basins.json';
import cloudSitesJson from '../../../../public/data/ai/colonization/cloud-sites.json';
import economyJson from '../../../../public/data/colonization/economy.json';
import naturalGrowthJson from '../../../../public/data/colonization/natural-growth.json';
import profilesJson from '../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import terminatorProjectJson from '../../../../public/data/ai/colonization/terminator-project.json';
import marsOutpostsJson from '../../../../public/data/ai/colonization/outposts/mars.json';
import venusOutpostsJson from '../../../../public/data/ai/colonization/outposts/venus.json';
import jupiterOutpostsJson from '../../../../public/data/ai/colonization/outposts/jupiter.json';
import saturnOutpostsJson from '../../../../public/data/ai/colonization/outposts/saturn.json';
import uranusOutpostsJson from '../../../../public/data/ai/colonization/outposts/uranus.json';
import neptuneOutpostsJson from '../../../../public/data/ai/colonization/outposts/neptune.json';
import europaOutpostsJson from '../../../../public/data/ai/colonization/outposts/europa.json';
import enceladusOutpostsJson from '../../../../public/data/ai/colonization/outposts/enceladus.json';
import type { ColonizationContractDefinitions } from '../models/colonization-contract-definitions.model';
export const marsColonization = {
  ...marsHeaderJson,
  regions: [...northernJson, ...easternJson, ...southernJson, ...westernJson,
    ...provisionalOneJson, ...provisionalTwoJson, ...provisionalThreeJson],
};
export const venusColonization = {
  ...venusHeaderJson,
  regions: [...venusHighlandsJson, ...venusOceanBasinsJson],
};

/** Prepared site data stays in its authored placeholder state in every test. */
export const preparedCloudSites = cloudSitesJson;

/** Full prepared catalog fixture, preserving source authoring statuses and approval gates. */
export const preparedColonizationContracts = {
  ...economyJson,
  naturalGrowth: naturalGrowthJson,
  profiles: profilesJson,
  focuses: focusesJson,
  cloudSites: cloudSitesJson,
  terminator: terminatorProjectJson,
  outpostSites: [marsOutpostsJson, venusOutpostsJson, jupiterOutpostsJson,
    saturnOutpostsJson, uranusOutpostsJson, neptuneOutpostsJson, europaOutpostsJson, enceladusOutpostsJson],
} as unknown as ColonizationContractDefinitions;
