import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '../../i18n';

export const CHART_COLORS = {
  emerald: '#047857',
  emeraldSoft: '#10B981',
  slate: '#0F172A',
  slateMid: '#475569',
  teal: '#0D9488',
  amber: '#D97706',
  crimson: '#DC2626',
  muted: '#CBD5E1',
  grid: '#E2E8F0',
  axis: '#64748B',
} as const;

export function formatCompactINR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 10_000_000) {
    return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${(abs / 100_000).toFixed(2)} L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${Math.round(abs / 1_000)}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

// -----------------------------------------------------------------------------
// 1. Monthly Rental vs. Sale Income Trend Chart (Dual-Scale Separated)
// -----------------------------------------------------------------------------
export interface MonthlyIncomePoint {
  monthKey: string;
  label: string;
  rental: number;
  sale: number;
}

export interface RevenueTrendChartProps {
  data: MonthlyIncomePoint[];
  mode: 'both' | 'rental' | 'sale';
  height?: number;
}

function RevenueTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number; color?: string; name?: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-[10px] bg-white border border-[#E2E8F0] px-3.5 py-2.5 shadow-sm text-xs">
      <p className="font-semibold text-[#0F172A] mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-5">
            <span className="inline-flex items-center gap-1.5 text-[#475569]">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono-num font-semibold text-[#0F172A]">
              {formatINR(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RevenueTrendChart({ data, mode, height = 270 }: RevenueTrendChartProps) {
  const showRental = mode === 'both' || mode === 'rental';
  const showSale = mode === 'both' || mode === 'sale';

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <defs>
            <linearGradient id="jasujaRentalFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={CHART_COLORS.emerald} stopOpacity={0.2} />
              <stop offset="95%" stopColor={CHART_COLORS.emerald} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
            axisLine={{ stroke: CHART_COLORS.grid }}
            tickLine={false}
          />
          {showRental && (
            <YAxis
              yAxisId="rental"
              orientation="left"
              tickFormatter={(v) => formatCompactINR(Number(v))}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              axisLine={false}
              tickLine={false}
              width={66}
            />
          )}
          {showSale && (
            <YAxis
              yAxisId="sale"
              orientation={showRental ? 'right' : 'left'}
              tickFormatter={(v) => formatCompactINR(Number(v))}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              axisLine={false}
              tickLine={false}
              width={68}
            />
          )}
          <Tooltip content={<RevenueTooltip />} />
          {showSale && (
            <Bar
              yAxisId="sale"
              dataKey="sale"
              name="Sale Income"
              fill={CHART_COLORS.slate}
              radius={[5, 5, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
          )}
          {showRental && (
            <Area
              yAxisId="rental"
              type="monotone"
              dataKey="rental"
              name="Rental Income"
              stroke={CHART_COLORS.emerald}
              strokeWidth={2.25}
              fill="url(#jasujaRentalFill)"
              dot={{ r: 3, fill: CHART_COLORS.emerald, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: CHART_COLORS.emerald, stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 2. Property Comparison Chart (Occupancy %, Parking Utilization %, or Yield)
// -----------------------------------------------------------------------------
export interface PropertyComparisonPoint {
  propertyId: string;
  name: string;
  occupancyPct: number;
  parkingPct: number;
  monthlyRental: number;
  flats: number;
  shops: number;
}

export interface PropertyComparisonChartProps {
  data: PropertyComparisonPoint[];
  metric: 'utilization' | 'yield';
  height?: number;
  onSelectProperty?: (propertyId: string) => void;
}

function ComparisonTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ payload?: PropertyComparisonPoint }>;
  metric: 'utilization' | 'yield';
}) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-[10px] bg-white border border-[#E2E8F0] px-3.5 py-2.5 shadow-sm text-xs space-y-1.5">
      <p className="font-semibold text-[#0F172A]">{row.name}</p>
      {metric === 'utilization' ? (
        <>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#475569]">Unit Occupancy</span>
            <span className="font-mono-num font-semibold text-[#047857]">{row.occupancyPct}%</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#475569]">Parking Allocated</span>
            <span className="font-mono-num font-semibold text-[#0D9488]">{row.parkingPct}%</span>
          </div>
          <div className="pt-1 border-t border-[#F1F5F9] text-[11px] text-[#64748B]">
            {row.flats} Flats · {row.shops} Shops
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#475569]">Monthly Lease Yield</span>
            <span className="font-mono-num font-semibold text-[#047857]">
              {formatINR(row.monthlyRental)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#475569]">Occupancy Rate</span>
            <span className="font-mono-num font-semibold text-[#0F172A]">{row.occupancyPct}%</span>
          </div>
        </>
      )}
    </div>
  );
}

export function PropertyComparisonChart({
  data,
  metric,
  height = 250,
  onSelectProperty,
}: PropertyComparisonChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: 2, bottom: 4 }}
          barGap={6}
          onClick={(state) => {
            if (!onSelectProperty || !state || !state.activeLabel) return;
            const hit = data.find((d) => d.name === state.activeLabel);
            if (hit) onSelectProperty(hit.propertyId);
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
            axisLine={{ stroke: CHART_COLORS.grid }}
            tickLine={false}
          />
          <YAxis
            domain={metric === 'utilization' ? [0, 100] : [0, 'auto']}
            tickFormatter={(v) =>
              metric === 'utilization' ? `${v}%` : formatCompactINR(Number(v))
            }
            tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
            axisLine={false}
            tickLine={false}
            width={metric === 'utilization' ? 42 : 64}
          />
          <Tooltip content={<ComparisonTooltip metric={metric} />} cursor={{ fill: '#F1F5F9' }} />
          {metric === 'utilization' ? (
            <>
              <Bar
                dataKey="occupancyPct"
                name="Occupancy %"
                fill={CHART_COLORS.emerald}
                radius={[5, 5, 0, 0]}
                maxBarSize={30}
                className={onSelectProperty ? 'cursor-pointer' : undefined}
                isAnimationActive={false}
              />
              <Bar
                dataKey="parkingPct"
                name="Parking %"
                fill={CHART_COLORS.teal}
                radius={[5, 5, 0, 0]}
                maxBarSize={30}
                className={onSelectProperty ? 'cursor-pointer' : undefined}
                isAnimationActive={false}
              />
            </>
          ) : (
            <Bar
              dataKey="monthlyRental"
              name="Monthly Rental Yield"
              fill={CHART_COLORS.emerald}
              radius={[5, 5, 0, 0]}
              maxBarSize={42}
              className={onSelectProperty ? 'cursor-pointer' : undefined}
              isAnimationActive={false}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 3. Architectural Donut Chart (Service Health, Asset Mix, Task Progress)
// -----------------------------------------------------------------------------
export interface DonutSlice {
  label: string;
  value: number;
  color: string;
  displayValue?: string;
}

export interface DonutBreakdownChartProps {
  slices: DonutSlice[];
  centerValue: string;
  centerLabel: string;
  size?: number;
}

export function DonutBreakdownChart({
  slices,
  centerValue,
  centerLabel,
  size = 164,
}: DonutBreakdownChartProps) {
  const nonZero = slices.filter((s) => s.value > 0);
  const safeData =
    nonZero.length > 0 ? nonZero : [{ label: 'No data', value: 1, color: CHART_COLORS.muted }];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={safeData}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={Math.round(size * 0.34)}
              outerRadius={Math.round(size * 0.46)}
              paddingAngle={nonZero.length > 1 ? 2 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {safeData.map((entry) => (
                <Cell key={entry.label} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: unknown, name: unknown) => [String(value ?? 0), String(name ?? '')]}
              contentStyle={{
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
          <span className="font-mono-num text-lg font-semibold text-[#0F172A] leading-tight">
            {centerValue}
          </span>
          <span className="text-[11px] text-[#64748B] mt-0.5">{centerLabel}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {slices.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[#475569] min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: s.color }}
                aria-hidden="true"
              />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="font-mono-num font-semibold text-[#0F172A] shrink-0">
              {s.displayValue ?? s.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 4. Utility / Payment Trend Area or Bar Chart (Tenant & Operations Views)
// -----------------------------------------------------------------------------
export interface SeriesPoint {
  label: string;
  value: number;
  secondary?: number;
}

export interface SingleSeriesChartProps {
  data: SeriesPoint[];
  variant?: 'area' | 'bar';
  color?: string;
  unitSuffix?: string;
  isCurrency?: boolean;
  seriesLabel: string;
  height?: number;
}

export function SingleSeriesChart({
  data,
  variant = 'area',
  color = CHART_COLORS.emerald,
  unitSuffix = '',
  isCurrency = false,
  seriesLabel,
  height = 220,
}: SingleSeriesChartProps) {
  const formatVal = (v: number) =>
    isCurrency ? formatINR(v) : `${v.toLocaleString('en-IN')}${unitSuffix}`;
  const formatTick = (v: number) =>
    isCurrency ? formatCompactINR(v) : `${v.toLocaleString('en-IN')}${unitSuffix}`;

  const gradId = `jasujaSingleFill-${seriesLabel.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        {variant === 'bar' ? (
          <BarChart data={data} margin={{ top: 10, right: 10, left: 2, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              axisLine={{ stroke: CHART_COLORS.grid }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatTick(Number(v))}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              axisLine={false}
              tickLine={false}
              width={isCurrency ? 64 : 56}
            />
            <Tooltip
              formatter={(value: unknown) => [formatVal(Number(value ?? 0)), seriesLabel]}
              contentStyle={{
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                fontSize: '12px',
              }}
              cursor={{ fill: '#F1F5F9' }}
            />
            <Bar
              dataKey="value"
              name={seriesLabel}
              fill={color}
              radius={[5, 5, 0, 0]}
              maxBarSize={36}
              isAnimationActive={false}
            />
          </BarChart>
        ) : (
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 2, bottom: 4 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.22} />
                <stop offset="95%" stopColor={color} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              axisLine={{ stroke: CHART_COLORS.grid }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatTick(Number(v))}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              axisLine={false}
              tickLine={false}
              width={isCurrency ? 64 : 56}
            />
            <Tooltip
              formatter={(value: unknown) => [formatVal(Number(value ?? 0)), seriesLabel]}
              contentStyle={{
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                fontSize: '12px',
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              name={seriesLabel}
              stroke={color}
              strokeWidth={2.25}
              fill={`url(#${gradId})`}
              dot={{ r: 3, fill: color, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: color, stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 5. Executive Horizontal Progress Meter (No Color-Only Signaling)
// -----------------------------------------------------------------------------
export interface HorizontalProgressMeterProps {
  label: string;
  statusText: string;
  percent: number;
  tone?: 'emerald' | 'amber' | 'crimson' | 'slate';
  subtext?: string;
}

export function HorizontalProgressMeter({
  label,
  statusText,
  percent,
  tone = 'emerald',
  subtext,
}: HorizontalProgressMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const fillColor =
    tone === 'crimson'
      ? 'bg-[#DC2626]'
      : tone === 'amber'
        ? 'bg-[#D97706]'
        : tone === 'slate'
          ? 'bg-[#0F172A]'
          : 'bg-[#047857]';

  const statusColor =
    tone === 'crimson'
      ? 'text-[#B91C1C]'
      : tone === 'amber'
        ? 'text-[#B45309]'
        : tone === 'slate'
          ? 'text-[#334155]'
          : 'text-[#047857]';

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-[#0F172A]">{label}</span>
        <span className={`font-mono-num font-semibold ${statusColor}`}>{statusText}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${fillColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {subtext && <p className="text-[11px] text-[#64748B]">{subtext}</p>}
    </div>
  );
}
