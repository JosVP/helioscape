import marsHeaderJson from '../../../../public/data/colonization/mars.json';
import easternJson from '../../../../public/data/colonization/mars-regions/eastern-highlands.json';
import northernJson from '../../../../public/data/colonization/mars-regions/northern-plains.json';
import southernJson from '../../../../public/data/colonization/mars-regions/southern-basins.json';
import westernJson from '../../../../public/data/colonization/mars-regions/western-highlands.json';
import venusHeaderJson from '../../../../public/data/colonization/venus.json';
import venusHighlandsJson from '../../../../public/data/colonization/venus-regions/highlands.json';
import venusOceanBasinsJson from '../../../../public/data/colonization/venus-regions/ocean-basins.json';
export const marsColonization = {
  ...marsHeaderJson,
  regions: [...northernJson, ...easternJson, ...southernJson, ...westernJson],
};
export const venusColonization = {
  ...venusHeaderJson,
  regions: [...venusHighlandsJson, ...venusOceanBasinsJson],
};
