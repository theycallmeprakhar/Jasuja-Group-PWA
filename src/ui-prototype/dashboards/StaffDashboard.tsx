import React, { useMemo, useState } from 'react';
import {
  Car,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BRAND } from '../../config/brand';
import { CleaningRecord, ServiceModuleKey, UserRecord } from '../../mock/types';
import { useJasujaStore } from '../../state/JasujaStore';
import { CHART_COLORS, DonutBreakdownChart } from '../analytics/ExecutiveCharts';
import { PdfReportModal } from '../analytics/PdfReportModal';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { ToastMessage } from '../primitives/Toast';

export interface StaffDashboardProps {
  staffUser: UserRecord;
  onOpenService: (service: ServiceModuleKey, propertyId?: string) => void;
  onToast: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;
}

export function StaffDashboard({ staffUser, onOpenService, onToast }: StaffDashboardProps) {
  const {
    properties,
    services,
    updateCleaningStatus,
    toggleVisitorParkingExit,
    updateServiceRequestStatus,
  } = useJasujaStore();

  const assignedIds = useMemo(
    () => staffUser.staffPropertyIds ?? properties.map((p) => p.id),
    [staffUser.staffPropertyIds, properties]
  );

  const [siteFilter, setSiteFilter] = useState<string>('all');
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const assignedProperties = useMemo(
    () => properties.filter((p) => assignedIds.includes(p.id)),
    [properties, assignedIds]
  );

  const activeSet = useMemo(() => {
    if (siteFilter === 'all' || !assignedIds.includes(siteFilter)) {
      return new Set(assignedIds);
    }
    return new Set([siteFilter]);
  }, [siteFilter, assignedIds]);

  const scopedCleaning = useMemo(
    () => services.cleaningRecords.filter((c) => activeSet.has(c.propertyId)),
    [services.cleaningRecords, activeSet]
  );

  const scopedSecurity = useMemo(
    () => services.securityRecords.filter((s) => activeSet.has(s.propertyId)),
    [services.securityRecords, activeSet]
  );

  const scopedVisitors = useMemo(
    () => services.visitorParkingRecords.filter((v) => activeSet.has(v.propertyId)),
    [services.visitorParkingRecords, activeSet]
  );

  const scopedRequests = useMemo(
    () => services.serviceRequests.filter((r) => activeSet.has(r.propertyId)),
    [services.serviceRequests, activeSet]
  );

  const kpis = useMemo(() => {
    const cleaningDone = scopedCleaning.filter((c) => c.status === 'Completed').length;
    const cleaningPct =
      scopedCleaning.length > 0 ? Math.round((cleaningDone / scopedCleaning.length) * 100) : 100;
    const guardsOnDuty = scopedSecurity
      .filter((s) => s.status === 'Active')
      .reduce((sum, s) => sum + s.guardsOnDuty, 0);
    const parkedVisitors = scopedVisitors.filter((v) => v.status === 'Parked').length;
    const openRequests = scopedRequests.filter((r) => r.status !== 'Resolved').length;

    const totalTasks = scopedCleaning.length + scopedRequests.length;
    const completedTasks =
      cleaningDone + scopedRequests.filter((r) => r.status === 'Resolved').length;
    const inProgressTasks =
      scopedCleaning.filter((c) => c.status === 'In Progress').length +
      scopedRequests.filter((r) => r.status === 'In Progress').length;
    const pendingTasks = Math.max(0, totalTasks - completedTasks - inProgressTasks);
    const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;

    return {
      cleaningDone,
      cleaningTotal: scopedCleaning.length,
      cleaningPct,
      activePosts: scopedSecurity.filter((s) => s.status === 'Active').length,
      guardsOnDuty,
      parkedVisitors,
      openRequests,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      completionPct,
    };
  }, [scopedCleaning, scopedSecurity, scopedVisitors, scopedRequests]);

  const siteWorkloadData = useMemo(() => {
    return assignedProperties
      .filter((p) => activeSet.has(p.id))
      .map((prop) => {
        const guards = services.securityRecords
          .filter((s) => s.propertyId === prop.id && s.status === 'Active')
          .reduce((sum, s) => sum + s.guardsOnDuty, 0);
        const cleaningTasks = services.cleaningRecords.filter((c) => c.propertyId === prop.id).length;
        const activeVisitors = services.visitorParkingRecords.filter(
          (v) => v.propertyId === prop.id && v.status === 'Parked'
        ).length;
        const openReqs = services.serviceRequests.filter(
          (r) => r.propertyId === prop.id && r.status !== 'Resolved'
        ).length;
        return {
          name: prop.name.replace('Jasuja ', ''),
          guards,
          cleaningTasks,
          activeTicketsAndVisitors: activeVisitors + openReqs,
        };
      });
  }, [
    assignedProperties,
    activeSet,
    services.securityRecords,
    services.cleaningRecords,
    services.visitorParkingRecords,
    services.serviceRequests,
  ]);

  const handleAdvanceCleaning = (record: CleaningRecord) => {
    const next: CleaningRecord['status'] =
      record.status === 'Scheduled'
        ? 'In Progress'
        : record.status === 'In Progress'
          ? 'Completed'
          : 'Scheduled';
    updateCleaningStatus(record.id, next);
    onToast('Cleaning log updated', `${record.zone} marked ${next}.`, 'success');
  };

  const scopeLabel =
    siteFilter === 'all'
      ? `All ${assignedProperties.length} Assigned Sites`
      : assignedProperties.find((p) => p.id === siteFilter)?.name ?? 'Assigned Site';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="font-medium text-[#047857]">{BRAND.name}</span>
            <span aria-hidden="true">·</span>
            <span>Operations Staff</span>
            <span aria-hidden="true">·</span>
            <span>{staffUser.staffDepartment ?? 'Facility Operations'}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
            Shift Operations &amp; Field Console
          </h1>
          <p className="text-sm text-[#475569]">
            Signed in as <span className="font-medium text-[#0F172A]">{staffUser.displayName}</span>
            . Update housekeeping zones, manage visitor gate check-outs, and resolve resident
            requests live.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3 shrink-0">
          {assignedProperties.length > 1 && (
            <div className="sm:min-w-[220px]">
              <label
                htmlFor="staff-site-selector"
                className="block text-[11px] font-medium text-[#64748B] mb-1"
              >
                Active Site Scope
              </label>
              <select
                id="staff-site-selector"
                value={siteFilter}
                onChange={(e) => setSiteFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-[10px] bg-white px-3 py-1.5 text-sm font-medium text-[#0F172A] border border-[#CBD5E1]"
              >
                <option value="all">All Assigned Sites ({assignedProperties.length})</option>
                {assignedProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button
            variant="primary"
            size="sm"
            leftIcon={<FileDown className="w-4 h-4" />}
            onClick={() => setPdfModalOpen(true)}
          >
            Export Shift PDF
          </Button>
        </div>
      </div>

      {/* 4 Operations KPI Bento Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="md" onClick={() => onOpenService('cleaning', siteFilter)}>
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Cleaning Completed</span>
            <Sparkles className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#047857] mt-2">
            {kpis.cleaningPct}%
          </p>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
            {kpis.cleaningDone} of {kpis.cleaningTotal} zones serviced
          </p>
        </Card>

        <Card padding="md" onClick={() => onOpenService('security', siteFilter)}>
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Guards on Duty</span>
            <Shield className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {kpis.guardsOnDuty}
          </p>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
            Across {kpis.activePosts} active gate &amp; lobby posts
          </p>
        </Card>

        <Card padding="md" onClick={() => onOpenService('visitor-parking', siteFilter)}>
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Visitors Parked Now</span>
            <Car className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {kpis.parkedVisitors}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Short-term visitor bays occupied</p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Open Tenant Requests</span>
            <Wrench className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {kpis.openRequests}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Awaiting field resolution</p>
        </Card>
      </div>

      {/* Visual Shift Analytics Row (5 + 7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card padding="md" className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Shift Task Completion Breakdown
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Combined cleaning schedules and resident service requests.
            </p>
          </div>

          <div className="py-2">
            <DonutBreakdownChart
              slices={[
                { label: 'Completed / Resolved', value: kpis.completedTasks, color: CHART_COLORS.emerald },
                { label: 'In Progress', value: kpis.inProgressTasks, color: CHART_COLORS.amber },
                { label: 'Scheduled / Open', value: kpis.pendingTasks, color: CHART_COLORS.slate },
              ]}
              centerValue={`${kpis.completionPct}%`}
              centerLabel="Complete"
            />
          </div>

          <div className="pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
            Every status change below updates Manager and CEO dashboards in real time.
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Site Workload &amp; Security Deployment
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Guards deployed, cleaning zones, and active visitor/ticket load per site.
            </p>
          </div>

          <div style={{ width: '100%', height: 230 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={siteWorkloadData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
                  axisLine={{ stroke: CHART_COLORS.grid }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
                  axisLine={false}
                  tickLine={false}
                  width={34}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                  cursor={{ fill: '#F1F5F9' }}
                />
                <Bar
                  dataKey="guards"
                  name="Guards on Duty"
                  fill={CHART_COLORS.emerald}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="cleaningTasks"
                  name="Cleaning Zones"
                  fill={CHART_COLORS.teal}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="activeTicketsAndVisitors"
                  name="Visitors & Open Tickets"
                  fill={CHART_COLORS.amber}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#047857]" />
              Guards on Duty
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0D9488]" />
              Cleaning Zones
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />
              Visitors &amp; Open Requests
            </span>
          </div>
        </Card>
      </div>

      {/* Actionable Shift Boards (6 + 6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Cleaning Schedule Action Board */}
        <Card padding="none" className="lg:col-span-6 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Housekeeping &amp; Cleaning Checklist
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Tap any task button to update live shift completion.
              </p>
            </div>
            <ClipboardCheck className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {scopedCleaning.map((c) => {
              const prop = properties.find((p) => p.id === c.propertyId);
              return (
                <div
                  key={c.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] text-[#64748B]">
                      <span className="font-medium text-[#047857]">{prop?.name}</span>
                      {' · '}
                      {c.schedule}
                      {' · '}
                      Last {c.lastServicedDate}
                    </p>
                    <p className="text-sm font-medium text-[#0F172A]">{c.zone}</p>
                    <p className="text-xs text-[#64748B]">{c.teamOrVendor}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-semibold ${
                        c.status === 'Completed'
                          ? 'text-[#047857]'
                          : c.status === 'In Progress'
                            ? 'text-[#B45309]'
                            : 'text-[#64748B]'
                      }`}
                    >
                      {c.status}
                    </span>
                    <Button
                      variant={c.status === 'Completed' ? 'ghost' : 'secondary'}
                      size="sm"
                      onClick={() => handleAdvanceCleaning(c)}
                    >
                      {c.status === 'Scheduled'
                        ? 'Start'
                        : c.status === 'In Progress'
                          ? 'Complete'
                          : 'Re-open'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Visitor Gate + Tenant Requests Board */}
        <div className="lg:col-span-6 space-y-5">
          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Live Visitor Gate &amp; Parking Log
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Check out departing visitor vehicles from short-term bays.
                </p>
              </div>
              <Car className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {scopedVisitors.map((v) => {
                const prop = properties.find((p) => p.id === v.propertyId);
                return (
                  <div
                    key={v.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">
                        {v.visitorName} · <span className="font-mono-num">{v.vehicleNumber}</span>
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {prop?.name} · Bay {v.visitorBayCode} · {v.checkInTime}
                      </p>
                    </div>
                    <Button
                      variant={v.status === 'Parked' ? 'secondary' : 'ghost'}
                      size="sm"
                      onClick={() => {
                        toggleVisitorParkingExit(v.id);
                        onToast(
                          'Visitor status updated',
                          `${v.vehicleNumber} marked ${v.status === 'Parked' ? 'Exited' : 'Parked'}.`,
                          'info'
                        );
                      }}
                    >
                      {v.status === 'Parked' ? 'Check Out' : 'Exited'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Assigned Resident Service Requests
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Resolve active unit requests raised by tenants.
                </p>
              </div>
              <Wrench className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {scopedRequests.map((req) => {
                const prop = properties.find((p) => p.id === req.propertyId);
                return (
                  <div
                    key={req.id}
                    className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#64748B]">
                        <span className="font-mono-num text-[#047857] font-medium">{req.id}</span>
                        {' · '}
                        {req.category} · {prop?.name}
                      </p>
                      <p className="font-medium text-[#0F172A] mt-0.5">{req.summary}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-semibold ${
                          req.status === 'Resolved'
                            ? 'text-[#047857]'
                            : req.status === 'In Progress'
                              ? 'text-[#B45309]'
                              : 'text-[#0F172A]'
                        }`}
                      >
                        {req.status}
                      </span>
                      {req.status !== 'Resolved' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          onClick={() => {
                            updateServiceRequestStatus(req.id, 'Resolved');
                            onToast('Request resolved', `${req.id} closed by ${staffUser.displayName}.`, 'success');
                          }}
                        >
                          Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Shift Operations PDF Report Modal */}
      <PdfReportModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        reportTitle={`${BRAND.name} — Facility & Security Shift Report`}
        reportSubtitle={`Operational Handover Summary · ${staffUser.staffDepartment ?? 'Site Operations'}`}
        preparedFor={staffUser.displayName}
        roleTitle={staffUser.roleTitle}
        scopeLabel={scopeLabel}
        kpis={[
          {
            label: 'Shift Completion',
            value: `${kpis.completionPct}%`,
            sublabel: `${kpis.completedTasks} tasks closed`,
          },
          {
            label: 'Cleaning Zones',
            value: `${kpis.cleaningDone}/${kpis.cleaningTotal}`,
            sublabel: `${kpis.cleaningPct}% completed`,
          },
          {
            label: 'Security Coverage',
            value: `${kpis.guardsOnDuty} Guards`,
            sublabel: `${kpis.activePosts} active posts`,
          },
          {
            label: 'Visitors & Requests',
            value: `${kpis.parkedVisitors} Parked`,
            sublabel: `${kpis.openRequests} open requests`,
          },
        ]}
        sections={[
          {
            id: 'staff-completion',
            label: 'Shift Task Completion Status',
            content: (
              <DonutBreakdownChart
                slices={[
                  { label: 'Completed / Resolved', value: kpis.completedTasks, color: CHART_COLORS.emerald },
                  { label: 'In Progress', value: kpis.inProgressTasks, color: CHART_COLORS.amber },
                  { label: 'Scheduled / Open', value: kpis.pendingTasks, color: CHART_COLORS.slate },
                ]}
                centerValue={`${kpis.completionPct}%`}
                centerLabel="Complete"
                size={150}
              />
            ),
          },
        ]}
        tables={[
          {
            title: 'Housekeeping & Cleaning Status Log',
            columns: ['Property', 'Zone', 'Schedule', 'Vendor', 'Status'],
            rows: scopedCleaning.map((c) => [
              properties.find((p) => p.id === c.propertyId)?.name ?? c.propertyId,
              c.zone,
              c.schedule,
              c.teamOrVendor,
              c.status,
            ]),
          },
          {
            title: 'Active Security Guard Roster',
            columns: ['Property', 'Post', 'Shift', 'Agency', 'Guards'],
            rows: scopedSecurity.map((s) => [
              properties.find((p) => p.id === s.propertyId)?.name ?? s.propertyId,
              s.postName,
              s.shift,
              s.agencyName,
              s.guardsOnDuty,
            ]),
          },
        ]}
      />
    </div>
  );
}
