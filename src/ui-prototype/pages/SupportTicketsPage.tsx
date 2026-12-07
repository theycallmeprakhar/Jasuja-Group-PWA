import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  UserCheck,
  X,
} from 'lucide-react';
import { formatDateTimeIST, formatShortId } from '../../i18n';
import {
  SupportTicketCategory,
  SupportTicketStatus,
  UserRecord,
} from '../../mock/types';
import { useJasujaStore } from '../../state/JasujaStore';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Input, Select } from '../primitives/Input';

export interface SupportTicketsPageProps {
  activeUser: UserRecord;
  visiblePropertyIds: string[];
  onNotify: (title: string, description?: string) => void;
}

const CATEGORIES: SupportTicketCategory[] = [
  'Billing & Payment',
  'Rent Agreement',
  'Maintenance & Facility',
  'Visitor Parking',
  'General Query',
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function statusBadgeProps(status: SupportTicketStatus) {
  if (status === 'Open') {
    return { tone: 'warning' as const, icon: 'pending' as const, label: 'Awaiting Reply' };
  }
  if (status === 'Replied') {
    return { tone: 'info' as const, icon: 'info' as const, label: 'Manager Replied' };
  }
  return { tone: 'success' as const, icon: 'verified' as const, label: 'Resolved' };
}

export function SupportTicketsPage({
  activeUser,
  visiblePropertyIds,
  onNotify,
}: SupportTicketsPageProps) {
  const {
    properties,
    subProperties,
    occupants,
    services,
    getAssignedManagerForProperty,
    createSupportTicket,
    replyToSupportTicket,
    updateSupportTicketStatus,
    markTicketViewed,
  } = useJasujaStore();

  const isTenant = activeUser.role === 'tenant';
  const isBuilder = activeUser.role === 'builder';

  const visibleSet = useMemo(() => new Set(visiblePropertyIds), [visiblePropertyIds]);

  const occupantProfile = useMemo(() => {
    if (!isTenant) return null;
    return (
      occupants.find((o) => `USR-${o.id}` === activeUser.id) ??
      occupants.find((o) => o.subPropertyId === activeUser.tenantUnitId) ??
      null
    );
  }, [isTenant, occupants, activeUser.id, activeUser.tenantUnitId]);

  const tenantProperty = useMemo(
    () =>
      properties.find(
        (p) => p.id === (occupantProfile?.propertyId ?? activeUser.tenantPropertyId)
      ) ?? null,
    [properties, occupantProfile, activeUser.tenantPropertyId]
  );

  const tenantUnit = useMemo(
    () =>
      subProperties.find(
        (u) => u.id === (occupantProfile?.subPropertyId ?? activeUser.tenantUnitId)
      ) ?? null,
    [subProperties, occupantProfile, activeUser.tenantUnitId]
  );

  const scopedTickets = useMemo(() => {
    if (isTenant) {
      return services.supportTickets.filter(
        (t) =>
          t.raisedByUserId === activeUser.id ||
          (activeUser.tenantUnitId && t.subPropertyId === activeUser.tenantUnitId)
      );
    }
    return services.supportTickets.filter((t) => visibleSet.has(t.propertyId));
  }, [services.supportTickets, isTenant, activeUser.id, activeUser.tenantUnitId, visibleSet]);

  const [statusFilter, setStatusFilter] = useState<'All' | SupportTicketStatus>('All');
  const [propertyFilter, setPropertyFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    scopedTickets[0]?.id ?? null
  );
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState('');

  // New ticket modal state (Tenant / Shopkeeper)
  const [createOpen, setCreateOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicketCategory>('Billing & Payment');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [messageBody, setMessageBody] = useState('');
  const [createError, setCreateError] = useState('');

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedTickets.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (propertyFilter !== 'ALL' && t.propertyId !== propertyFilter) return false;
      if (!q) return true;
      const propName = properties.find((p) => p.id === t.propertyId)?.name.toLowerCase() ?? '';
      const unitNum =
        subProperties.find((u) => u.id === t.subPropertyId)?.unitNumber.toLowerCase() ?? '';
      return (
        t.id.toLowerCase().includes(q) ||
        formatShortId('TKT', t.id).toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.raisedByName.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        propName.includes(q) ||
        unitNum.includes(q)
      );
    });
  }, [scopedTickets, statusFilter, propertyFilter, searchQuery, properties, subProperties]);

  // Keep selectedTicketId synced with visible filtered list
  useEffect(() => {
    if (filteredTickets.length === 0) {
      setSelectedTicketId(null);
      return;
    }
    if (!selectedTicketId || !filteredTickets.some((t) => t.id === selectedTicketId)) {
      setSelectedTicketId(filteredTickets[0].id);
    }
  }, [filteredTickets, selectedTicketId]);

  const selectedTicket = useMemo(
    () => scopedTickets.find((t) => t.id === selectedTicketId) ?? null,
    [scopedTickets, selectedTicketId]
  );

  useEffect(() => {
    if (selectedTicket?.id) {
      markTicketViewed(selectedTicket.id);
    }
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [selectedTicket?.id, selectedTicket?.messages.length, markTicketViewed]);

  const counts = useMemo(
    () => ({
      all: scopedTickets.length,
      open: scopedTickets.filter((t) => t.status === 'Open').length,
      replied: scopedTickets.filter((t) => t.status === 'Replied').length,
      resolved: scopedTickets.filter((t) => t.status === 'Resolved').length,
    }),
    [scopedTickets]
  );

  const visiblePropertiesList = useMemo(
    () => properties.filter((p) => visibleSet.has(p.id)),
    [properties, visibleSet]
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!tenantProperty || !tenantUnit) {
      setCreateError('Your account is not linked to an active unit yet.');
      return;
    }

    const res = createSupportTicket({
      propertyId: tenantProperty.id,
      subPropertyId: tenantUnit.id,
      raisedByUserId: activeUser.id,
      raisedByName: activeUser.displayName,
      occupantType: occupantProfile?.occupantType ?? activeUser.occupantType ?? 'tenant',
      subject,
      category,
      priority,
      message: messageBody,
    });

    if (!res.ok) {
      setCreateError(res.error);
      return;
    }

    setSubject('');
    setCategory('Billing & Payment');
    setPriority('Normal');
    setMessageBody('');
    setCreateOpen(false);
    setStatusFilter('All');
    setSelectedTicketId(res.data.id);
    onNotify(
      `Ticket ${res.data.id} submitted`,
      'Your property manager has been notified and will reply in this thread.'
    );
  };

  const handleSendReply = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedTicket) return;
    setReplyError('');
    const res = replyToSupportTicket(selectedTicket.id, {
      senderUserId: activeUser.id,
      senderName: activeUser.displayName,
      senderRole: activeUser.role,
      body: replyDraft,
    });
    if (!res.ok) {
      setReplyError(res.error);
      return;
    }
    setReplyDraft('');
    onNotify(
      isTenant ? 'Follow-up message sent' : `Reply sent on ${selectedTicket.id}`,
      isTenant
        ? 'Your manager can see your follow-up right away.'
        : `${selectedTicket.raisedByName} can now view your response.`
    );
  };

  const handleToggleResolve = () => {
    if (!selectedTicket) return;
    const nextStatus: SupportTicketStatus =
      selectedTicket.status === 'Resolved' ? 'Open' : 'Resolved';
    updateSupportTicketStatus(selectedTicket.id, nextStatus);
    onNotify(
      nextStatus === 'Resolved'
        ? `Ticket ${selectedTicket.id} resolved`
        : `Ticket ${selectedTicket.id} reopened`
    );
  };

  const selectedProp = selectedTicket
    ? properties.find((p) => p.id === selectedTicket.propertyId) ?? null
    : null;
  const selectedUnit = selectedTicket
    ? subProperties.find((u) => u.id === selectedTicket.subPropertyId) ?? null
    : null;
  const assignedMgr = selectedProp ? getAssignedManagerForProperty(selectedProp.id) : null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[13px] font-medium text-[#047857]">
            {isTenant
              ? 'Occupant Helpdesk'
              : isBuilder
                ? 'Organization Helpdesk'
                : 'Property Manager Desk'}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0F172A]">
            Support Tickets &amp; Queries
          </h1>
          <p className="text-sm text-[#475569]">
            {isTenant
              ? 'Ask questions about billing, agreements, parking, or unit facilities and receive direct replies from your property manager.'
              : isBuilder
                ? 'Monitor tenant and shopkeeper queries across all Jasuja Group properties and step in whenever executive assistance is needed.'
                : 'Respond directly to tenant and shopkeeper questions for properties assigned under your management.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quiet typographic KPI counters */}
          <div className="hidden md:flex items-center divide-x divide-[#E2E8F0] rounded-[12px] border border-[#E5ECE9] bg-white px-3 py-2 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="px-3">
              <span className="text-[#64748B]">Open</span>{' '}
              <span className="font-mono font-semibold text-[#B45309] tabular-nums ml-1">
                {counts.open}
              </span>
            </div>
            <div className="px-3">
              <span className="text-[#64748B]">Replied</span>{' '}
              <span className="font-mono font-semibold text-[#0F766E] tabular-nums ml-1">
                {counts.replied}
              </span>
            </div>
            <div className="px-3">
              <span className="text-[#64748B]">Resolved</span>{' '}
              <span className="font-mono font-semibold text-[#047857] tabular-nums ml-1">
                {counts.resolved}
              </span>
            </div>
          </div>

          {isTenant && (
            <Button
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setCreateError('');
                setCreateOpen(true);
              }}
            >
              New Support Ticket
            </Button>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Segmented status tabs */}
        <div
          role="tablist"
          aria-label="Filter support tickets by status"
          className="inline-flex items-center rounded-[12px] bg-[#E9EEF7]/85 p-1 border border-[#DCE3F0] self-start"
        >
          {(
            [
              { key: 'All', label: 'All', count: counts.all },
              { key: 'Open', label: 'Awaiting Reply', count: counts.open },
              { key: 'Replied', label: 'Replied', count: counts.replied },
              { key: 'Resolved', label: 'Resolved', count: counts.resolved },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-[#059669] font-semibold' : 'text-[#64748B]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Property Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          {!isTenant && visiblePropertiesList.length > 1 && (
            <select
              aria-label="Filter tickets by property"
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value)}
              className="h-10 rounded-[10px] border border-[#D8E2DD] bg-white px-3 text-xs font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none"
            >
              <option value="ALL">All Assigned Properties ({visiblePropertiesList.length})</option>
              {visiblePropertiesList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject, unit, or ID…"
              className="h-10 w-full rounded-[10px] border border-[#D8E2DD] bg-white pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Main Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 min-h-[560px]">
        {/* Left Pane: Ticket Queue */}
        <div className="rounded-[16px] border border-[#E5ECE9] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03),0_4px_16px_-8px_rgba(15,23,42,0.06)] flex flex-col overflow-hidden max-h-[680px]">
          <div className="px-4 py-3 border-b border-[#EEF2F0] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#334155]">
              Conversations ({filteredTickets.length})
            </span>
            <span className="text-[11px] text-[#64748B]">Newest updated first</span>
          </div>

          <div className="flex-1 overflow-y-auto subtle-scroll divide-y divide-[#F1F5F3]">
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-10 h-10 rounded-[12px] bg-[#F1F5F3] text-[#64748B] flex items-center justify-center mx-auto">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#0F172A]">No matching tickets</p>
                <p className="text-xs text-[#64748B]">
                  {isTenant
                    ? 'Start a new support ticket whenever you have a question for your property manager.'
                    : 'Adjust your status or search filter to view other occupant conversations.'}
                </p>
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = t.id === selectedTicket?.id;
                const prop = properties.find((p) => p.id === t.propertyId);
                const unit = subProperties.find((u) => u.id === t.subPropertyId);
                const lastMsg = t.messages[t.messages.length - 1];
                const badge = statusBadgeProps(t.status);

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#ECFDF5]/85'
                        : 'bg-white hover:bg-[#F4F9F6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] font-medium text-[#64748B] tabular-nums">
                          {formatShortId('TKT', t.id)}
                        </span>
                        {t.priority === 'Urgent' && (
                          <span className="text-[11px] font-semibold text-[#B91C1C]">
                            · Urgent
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#64748B] shrink-0">{formatDateTimeIST(t.updatedAt)}</span>
                    </div>

                    <p
                      className={`text-[13.5px] leading-snug line-clamp-2 ${
                        isSelected ? 'font-semibold text-[#065F46]' : 'font-medium text-[#0F172A]'
                      }`}
                    >
                      {t.subject}
                    </p>

                    <p className="mt-1 text-xs text-[#64748B] truncate">
                      {t.raisedByName} · {t.occupantType === 'shopkeeper' ? 'Shopkeeper' : 'Tenant'}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#64748B] truncate">
                        {prop?.name ?? t.propertyId}
                        {unit
                          ? ` · ${unit.type === 'flat' ? 'Flat' : 'Shop'} ${unit.unitNumber}`
                          : ''}
                      </span>
                      <Badge
                        label={badge.label}
                        tone={badge.tone}
                        icon={badge.icon}
                        className="text-[11px] px-2 py-0.5"
                      />
                    </div>

                    {lastMsg && (
                      <p className="mt-2 text-[11.5px] text-[#475569] line-clamp-1">
                        <span className="font-medium text-[#334155]">
                          {lastMsg.senderName}:
                        </span>{' '}
                        {lastMsg.body}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Active Thread & Reply Composer */}
        <div className="rounded-[16px] border border-[#E5ECE9] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03),0_4px_16px_-8px_rgba(15,23,42,0.06)] flex flex-col overflow-hidden max-h-[680px]">
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-[14px] bg-[#ECFDF5] text-[#047857] flex items-center justify-center">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Select a conversation to view details
              </h2>
              <p className="text-xs text-[#64748B] max-w-sm">
                Choose any support ticket from the left list to read the conversation history and
                send a reply.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-5 py-4 border-b border-[#EEF2F0] flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-[#64748B] tabular-nums">
                      {formatShortId('TKT', selectedTicket.id)}
                    </span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="text-xs font-medium text-[#475569]">
                      {selectedTicket.category}
                    </span>
                    {selectedTicket.priority === 'Urgent' && (
                      <>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C]">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Urgent Priority
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="text-base sm:text-[17px] font-semibold text-[#0F172A] leading-snug">
                    {selectedTicket.subject}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Raised by{' '}
                    <span className="font-medium text-[#334155]">
                      {selectedTicket.raisedByName}
                    </span>{' '}
                    ({selectedTicket.occupantType === 'shopkeeper' ? 'Shopkeeper' : 'Tenant'})
                    {(() => {
                      const occ =
                        occupants.find((o) => o.subPropertyId === selectedTicket.subPropertyId) ??
                        occupants.find((o) => o.displayName === selectedTicket.raisedByName);
                      if (!occ) return null;
                      return (
                        <>
                          {occ.contactNumber ? ` · ${occ.contactNumber}` : ''}
                          {occ.email ? ` · ${occ.email}` : ''}
                        </>
                      );
                    })()}
                    {' · '}
                    {selectedProp?.name ?? selectedTicket.propertyId}
                    {selectedUnit
                      ? ` · ${selectedUnit.type === 'flat' ? 'Flat' : 'Shop'} ${selectedUnit.unitNumber}`
                      : ''}
                    {assignedMgr ? ` · Manager: ${assignedMgr.name}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge {...statusBadgeProps(selectedTicket.status)} />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleToggleResolve}
                    leftIcon={
                      selectedTicket.status === 'Resolved' ? (
                        <RotateCcw className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" />
                      )
                    }
                  >
                    {selectedTicket.status === 'Resolved' ? 'Reopen' : 'Mark Resolved'}
                  </Button>
                </div>
              </div>

              {/* Chronological Messages */}
              <div className="flex-1 overflow-y-auto subtle-scroll px-5 py-5 space-y-4 bg-[#F8FAFF]/60">
                {selectedTicket.messages.map((msg) => {
                  const isStaffReply = msg.senderRole === 'manager' || msg.senderRole === 'builder';
                  const isOwnMessage = msg.senderUserId === activeUser.id;
                  const roleLabel =
                    msg.senderRole === 'builder'
                      ? 'Vijay Jasuja · Super Admin'
                      : msg.senderRole === 'manager'
                        ? 'Property Manager'
                        : selectedTicket.occupantType === 'shopkeeper'
                          ? 'Shopkeeper'
                          : 'Tenant';

                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 mt-0.5 ${
                          isStaffReply
                            ? 'bg-[#059669] text-white'
                            : 'bg-[#E2E8F0] text-[#334155]'
                        }`}
                      >
                        {getInitials(msg.senderName)}
                      </div>

                      <div
                        className={`max-w-[82%] rounded-[14px] px-4 py-3 border ${
                          isStaffReply
                            ? 'bg-[#ECFDF5]/95 border-[#A7F3D0] text-[#064E3B]'
                            : 'bg-white border-[#DCE8E2] text-[#0F172A]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-1.5">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-semibold text-[#0F172A]">{msg.senderName}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span
                              className={`text-[11px] font-medium ${
                                isStaffReply ? 'text-[#047857]' : 'text-[#64748B]'
                              }`}
                            >
                              {roleLabel}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDateTimeIST(msg.sentAt)}
                          </span>
                        </div>
                        <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap text-[#1E293B]">
                          {msg.body}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={threadEndRef} />
              </div>

              {/* Reply Composer */}
              <form
                onSubmit={handleSendReply}
                className="p-4 border-t border-[#EEF2F0] bg-white space-y-2.5"
              >
                {selectedTicket.status === 'Resolved' && (
                  <div className="flex items-center gap-2 text-xs text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0]/70 rounded-[10px] px-3 py-2">
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <span>
                      This ticket is marked resolved. Sending a new reply will automatically reopen
                      the conversation.
                    </span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label htmlFor="ticket-reply-box" className="sr-only">
                      Write a reply
                    </label>
                    <textarea
                      id="ticket-reply-box"
                      rows={2}
                      value={replyDraft}
                      onChange={(e) => {
                        setReplyDraft(e.target.value);
                        if (replyError) setReplyError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          handleSendReply();
                        }
                      }}
                      placeholder={
                        isTenant
                          ? 'Write a follow-up question for your property manager…'
                          : `Reply to ${selectedTicket.raisedByName}…`
                      }
                      className="w-full rounded-[12px] border border-[#D8E2DD] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#047857] focus:outline-none resize-none"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    leftIcon={<Send className="w-4 h-4" />}
                    disabled={!replyDraft.trim()}
                    className="sm:h-[44px]"
                  >
                    {isTenant ? 'Send Message' : 'Send Reply'}
                  </Button>
                </div>

                {replyError && (
                  <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                    {replyError}
                  </p>
                )}
              </form>
            </>
          )}
        </div>
      </div>

      {/* New Support Ticket Modal (Tenant / Shopkeeper) */}
      {createOpen && isTenant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-ticket-modal-title"
        >
          <div className="w-full max-w-lg rounded-[18px] bg-white border border-[#E5ECE9] shadow-[0_24px_48px_-12px_rgba(15,23,42,0.22)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EEF2F0] flex items-center justify-between">
              <div>
                <h2
                  id="new-ticket-modal-title"
                  className="text-base font-semibold text-[#0F172A]"
                >
                  New Support Ticket
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {tenantProperty?.name ?? 'Assigned Property'}
                  {tenantUnit
                    ? ` · ${tenantUnit.type === 'flat' ? 'Flat' : 'Shop'} ${tenantUnit.unitNumber}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-8 h-8 rounded-[10px] text-[#64748B] hover:bg-[#F1F5F3] hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <Input
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Clarification on electricity meter reading or visitor bay request"
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportTicketCategory)}
                  options={CATEGORIES.map((c) => ({ value: c, label: c }))}
                />

                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-[#0F172A]">Priority</span>
                  <div className="grid grid-cols-2 gap-2 h-[44px] rounded-[12px] bg-[#F1F5F3] p-1 border border-[#E2E8E5]">
                    {(['Normal', 'Urgent'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setPriority(level)}
                        className={`rounded-[9px] text-xs font-medium transition-all cursor-pointer ${
                          priority === level
                            ? level === 'Urgent'
                              ? 'bg-[#FEF2F2] text-[#B91C1C] shadow-xs border border-[#FECACA]'
                              : 'bg-white text-[#0F172A] shadow-xs'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-ticket-message" className="text-sm font-medium text-[#0F172A]">
                  Question or Details
                </label>
                <textarea
                  id="new-ticket-message"
                  rows={4}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Explain your question or request clearly so your property manager can respond quickly…"
                  className="w-full rounded-[12px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#94A3B8] focus:border-[#047857] focus:outline-none resize-none"
                  required
                />
              </div>

              {createError && (
                <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                  {createError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button variant="secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" leftIcon={<Send className="w-4 h-4" />}>
                  Submit Ticket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
