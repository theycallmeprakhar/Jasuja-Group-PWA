import {
  IncomeRecord,
  ParkingSlotRecord,
  PropertyRecord,
  PropertyServicesDataset,
  SubPropertyRecord,
} from '../../mock/types';
import { MonthlyIncomePoint, PropertyComparisonPoint } from './ExecutiveCharts';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number.parseInt(m, 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx > 11) return ym;
  return `${MONTH_SHORT[idx]} ${y.slice(-2)}`;
}

/**
 * Aggregates separated Rental Income and Sale Income by YYYY-MM month key
 * directly from centralized income records.
 */
export function buildMonthlyIncomeSeries(
  records: IncomeRecord[],
  monthsCount: 6 | 12
): MonthlyIncomePoint[] {
  const bucket = new Map<string, { rental: number; sale: number }>();

  for (const r of records) {
    const ym = r.recordedDate.slice(0, 7);
    if (!ym || ym.length !== 7) continue;
    const entry = bucket.get(ym) ?? { rental: 0, sale: 0 };
    if (r.category === 'rental') entry.rental += r.amount;
    else entry.sale += r.amount;
    bucket.set(ym, entry);
  }

  const sortedKeys = Array.from(bucket.keys()).sort();
  const slicedKeys = sortedKeys.slice(-monthsCount);

  return slicedKeys.map((ym) => {
    const val = bucket.get(ym) ?? { rental: 0, sale: 0 };
    return {
      monthKey: ym,
      label: formatMonthLabel(ym),
      rental: val.rental,
      sale: val.sale,
    };
  });
}

/**
 * Computes per-property occupancy %, parking allocation %, monthly rental yield,
 * and unit counts from centralized store entities.
 */
export function buildPropertyComparisonSeries(
  properties: PropertyRecord[],
  subProperties: SubPropertyRecord[],
  parkingSlots: ParkingSlotRecord[],
  services: PropertyServicesDataset
): PropertyComparisonPoint[] {
  return properties.map((prop) => {
    const units = subProperties.filter((u) => u.propertyId === prop.id);
    const occupied = units.filter((u) => u.occupancyStatus === 'occupied').length;
    const occupancyPct = units.length > 0 ? Math.round((occupied / units.length) * 100) : 0;

    const slots = parkingSlots.filter((s) => s.propertyId === prop.id);
    const allocated = slots.filter((s) => s.allocatedSubPropertyId !== null).length;
    const parkingPct = slots.length > 0 ? Math.round((allocated / slots.length) * 100) : 0;

    const activeMonthlyRental = services.rentAgreements
      .filter((a) => a.propertyId === prop.id && a.status !== 'Draft')
      .reduce((sum, a) => sum + a.monthlyRent, 0);

    return {
      propertyId: prop.id,
      name: prop.name,
      occupancyPct,
      parkingPct,
      monthlyRental: activeMonthlyRental,
      flats: units.filter((u) => u.type === 'flat').length,
      shops: units.filter((u) => u.type === 'shop').length,
    };
  });
}

export interface ServiceHealthSummary {
  taxPaidCount: number;
  taxTotalCount: number;
  taxPaidPct: number;
  taxPendingAmount: number;
  elecPaidCount: number;
  elecTotalCount: number;
  elecPaidPct: number;
  elecDueAmount: number;
  elecTotalKwh: number;
  cleaningCompletedCount: number;
  cleaningTotalCount: number;
  cleaningPct: number;
  securityActivePosts: number;
  securityTotalPosts: number;
  securityGuardsTotal: number;
  securityPct: number;
  overallScorePct: number;
}

export function computeServiceHealth(
  services: PropertyServicesDataset,
  scopedPropertyIds?: Set<string>
): ServiceHealthSummary {
  const inScope = (pid: string) => (!scopedPropertyIds ? true : scopedPropertyIds.has(pid));

  const tax = services.propertyTaxRecords.filter((r) => inScope(r.propertyId));
  const taxPaidCount = tax.filter((r) => r.status === 'Paid').length;
  const taxPendingAmount = tax
    .filter((r) => r.status !== 'Paid')
    .reduce((sum, r) => sum + r.assessedAmount, 0);
  const taxPaidPct = tax.length > 0 ? Math.round((taxPaidCount / tax.length) * 100) : 100;

  // Use latest billing cycles (Dec 2026 / Nov 2026) electricity records for current utility health
  const elecAll = services.electricityRecords.filter((r) => inScope(r.propertyId));
  const elecCurrent = elecAll.filter(
    (r) => r.billingMonth === 'Dec 2026' || r.billingMonth === 'Nov 2026'
  );
  const elecTarget = elecCurrent.length > 0 ? elecCurrent : elecAll;
  const elecPaidCount = elecTarget.filter((r) => r.status === 'Paid').length;
  const elecDueAmount = elecTarget
    .filter((r) => r.status !== 'Paid')
    .reduce((sum, r) => sum + r.amount, 0);
  const elecTotalKwh = elecTarget.reduce((sum, r) => sum + r.unitsConsumedKwh, 0);
  const elecPaidPct =
    elecTarget.length > 0 ? Math.round((elecPaidCount / elecTarget.length) * 100) : 100;

  const cleaning = services.cleaningRecords.filter((r) => inScope(r.propertyId));
  const cleaningCompletedCount = cleaning.filter((r) => r.status === 'Completed').length;
  const cleaningPct =
    cleaning.length > 0 ? Math.round((cleaningCompletedCount / cleaning.length) * 100) : 100;

  const security = services.securityRecords.filter((r) => inScope(r.propertyId));
  const securityActivePosts = security.filter((r) => r.status === 'Active').length;
  const securityGuardsTotal = security
    .filter((r) => r.status === 'Active')
    .reduce((sum, r) => sum + r.guardsOnDuty, 0);
  const securityPct =
    security.length > 0 ? Math.round((securityActivePosts / security.length) * 100) : 100;

  const overallScorePct = Math.round((taxPaidPct + elecPaidPct + cleaningPct + securityPct) / 4);

  return {
    taxPaidCount,
    taxTotalCount: tax.length,
    taxPaidPct,
    taxPendingAmount,
    elecPaidCount,
    elecTotalCount: elecTarget.length,
    elecPaidPct,
    elecDueAmount,
    elecTotalKwh,
    cleaningCompletedCount,
    cleaningTotalCount: cleaning.length,
    cleaningPct,
    securityActivePosts,
    securityTotalPosts: security.length,
    securityGuardsTotal,
    securityPct,
    overallScorePct,
  };
}
