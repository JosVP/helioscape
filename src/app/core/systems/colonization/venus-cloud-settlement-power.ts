import type {
  CloudSettlementConfig, CloudSettlementOperatingState, CloudSettlementPowerUsage,
  CloudSettlementRecord,
} from '@app/core/models';

export function calculateCloudSettlementPowerUsage(
  cities: readonly CloudSettlementRecord[],
  operatingStates: Readonly<Record<string, CloudSettlementOperatingState>>,
  config: Pick<CloudSettlementConfig, 'power'>,
): CloudSettlementPowerUsage {
  const operational = cities.filter(city => operatingStates[city.id] !== 'lost');
  const activeLiftCount = operational.filter(city => operatingStates[city.id] === 'active_lift').length;
  const lifeSupportGw = operational.length * config.power.lifeSupportGw;
  const activeLiftGw = activeLiftCount * config.power.activeLiftGw;
  return { settlementCount: operational.length, lifeSupportGw, activeLiftGw,
    totalGw: lifeSupportGw + activeLiftGw };
}
