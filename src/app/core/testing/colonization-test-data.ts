import marsHeaderJson from '../../../../public/data/colonization/mars.json';
import easternJson from '../../../../public/data/colonization/mars-regions/eastern-highlands.json';
import northernJson from '../../../../public/data/colonization/mars-regions/northern-plains.json';
import southernJson from '../../../../public/data/colonization/mars-regions/southern-basins.json';
import westernJson from '../../../../public/data/colonization/mars-regions/western-highlands.json';
export const marsColonization = {
  ...marsHeaderJson,
  regions: [...northernJson, ...easternJson, ...southernJson, ...westernJson],
};
