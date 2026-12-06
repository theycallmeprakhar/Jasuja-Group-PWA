import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  FileSignature,
  Home,
  IndianRupee,
  LandPlot,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ParkingSquare,
  Receipt,
  Search,
  Shield,
  Sparkles,
  Store,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { Role, UserRecord, WorkspaceScreen } from '../../mock/types';
import { useJasujaStore } from '../../state/JasujaStore';
import { Button } from '../primitives/Button';
import { JasujaLogo } from '../primitives/JasujaLogo';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

export interface AppShellProps {
  activeUser: UserRecord;
  availableUsers: UserRecord[];
  activeScreen: WorkspaceScreen;
  breadcrumbs: BreadcrumbItem[];
  pendingProofsCount?: number;
  openTicketsCount?: number;
  onNavigate: (screen: WorkspaceScreen) => void;
  onOpenProperty?: (propertyId: string) => void;
  onSwitchUser: (userId: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

interface NavEntry {
  id: WorkspaceScreen;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
  badgeTone?: 'amber' | 'indigo';
}

interface NavSection {
  id: string;
  title: string | null;
  collapsible?: boolean;
  items: NavEntry[];
}

function getNavSectionsForRole(
  role: Role,
  pendingProofsCount: number,
  openTicketsCount: number
): NavSection[] {
  const iconCls = 'w-[15px] h-[15px] shrink-0';

  const serviceItems: NavEntry[] = [
    { id: 'service-rent-agreement', label: 'Rent Agreement', icon: <FileSignature className={iconCls} /> },
    { id: 'service-income', label: 'Income Ledger', icon: <IndianRupee className={iconCls} /> },
    { id: 'service-cleaning', label: 'Cleaning', icon: <Sparkles className={iconCls} /> },
    { id: 'service-security', label: 'Security', icon: <Shield className={iconCls} /> },
    { id: 'service-parking', label: 'Parking', icon: <ParkingSquare className={iconCls} /> },
    { id: 'service-property-tax', label: 'Property Tax', icon: <Landmark className={iconCls} /> },
    { id: 'service-visitor-parking', label: 'Visitor Parking', icon: <Car className={iconCls} /> },
    { id: 'service-electricity', label: 'Electricity', icon: <Zap className={iconCls} /> },
  ];

  if (role === 'builder') {
    return [
      {
        id: 'overview',
        title: null,
        items: [
          { id: 'dashboard', label: 'Executive Dashboard', icon: <LayoutDashboard className={iconCls} /> },
        ],
      },
      {
        id: 'assets',
        title: 'Asset Management',
        items: [
          { id: 'properties', label: 'Properties', icon: <Building2 className={iconCls} /> },
          { id: 'land-registration', label: 'Land Registration', icon: <LandPlot className={iconCls} /> },
          { id: 'flat-registration', label: 'Flat Registration', icon: <Home className={iconCls} /> },
          { id: 'shop-registration', label: 'Shop Registration', icon: <Store className={iconCls} /> },
        ],
      },
      {
        id: 'people',
        title: 'People & Helpdesk',
        items: [
          { id: 'property-managers', label: 'Property Managers', icon: <Users className={iconCls} /> },
          { id: 'tenants-shopkeepers', label: 'Tenants & Shopkeepers', icon: <UserCheck className={iconCls} /> },
          {
            id: 'payment-verifications',
            label: 'Payment Verifications',
            icon: <Receipt className={iconCls} />,
            badgeCount: pendingProofsCount,
            badgeTone: 'amber',
          },
          {
            id: 'support-tickets',
            label: 'Support Tickets',
            icon: <MessageSquare className={iconCls} />,
            badgeCount: openTicketsCount,
            badgeTone: 'indigo',
          },
        ],
      },
      {
        id: 'services',
        title: 'Property Services',
        collapsible: true,
        items: serviceItems,
      },
    ];
  }

  if (role === 'manager') {
    return [
      {
        id: 'overview',
        title: null,
        items: [
          { id: 'dashboard', label: 'Operations Dashboard', icon: <LayoutDashboard className={iconCls} /> },
          { id: 'properties', label: 'Assigned Properties', icon: <Building2 className={iconCls} /> },
        ],
      },
      {
        id: 'occupants',
        title: 'Occupants & Helpdesk',
        items: [
          { id: 'tenants-shopkeepers', label: 'Tenants & Shopkeepers', icon: <UserCheck className={iconCls} /> },
          {
            id: 'payment-verifications',
            label: 'Payment Verifications',
            icon: <Receipt className={iconCls} />,
            badgeCount: pendingProofsCount,
            badgeTone: 'amber',
          },
          {
            id: 'support-tickets',
            label: 'Support Tickets',
            icon: <MessageSquare className={iconCls} />,
            badgeCount: openTicketsCount,
            badgeTone: 'indigo',
          },
        ],
      },
      {
        id: 'services',
        title: 'Property Services',
        collapsible: true,
        items: serviceItems,
      },
    ];
  }

  if (role === 'tenant') {
    return [
      {
        id: 'overview',
        title: null,
        items: [
          { id: 'dashboard', label: 'My Unit Dashboard', icon: <LayoutDashboard className={iconCls} /> },
          {
            id: 'support-tickets',
            label: 'Support Tickets',
            icon: <MessageSquare className={iconCls} />,
            badgeCount: openTicketsCount,
            badgeTone: 'indigo',
          },
        ],
      },
      {
        id: 'unit-services',
        title: 'Bills & Unit Services',
        items: [
          { id: 'service-rent-agreement', label: 'Rent Agreement PDF', icon: <FileSignature className={iconCls} /> },
          { id: 'service-electricity', label: 'Electricity Bills', icon: <Zap className={iconCls} /> },
          { id: 'service-property-tax', label: 'Property Tax', icon: <Landmark className={iconCls} /> },
          { id: 'service-parking', label: 'Allocated Parking', icon: <ParkingSquare className={iconCls} /> },
          { id: 'service-visitor-parking', label: 'Visitor Parking', icon: <Car className={iconCls} /> },
        ],
      },
    ];
  }

  return [
    {
      id: 'overview',
      title: null,
      items: [
        { id: 'dashboard', label: 'Shift Console', icon: <LayoutDashboard className={iconCls} /> },
      ],
    },
    {
      id: 'site-ops',
      title: 'Site Operations',
      items: [
        { id: 'service-cleaning', label: 'Cleaning', icon: <Sparkles className={iconCls} /> },
        { id: 'service-security', label: 'Security', icon: <Shield className={iconCls} /> },
        { id: 'service-visitor-parking', label: 'Visitor Parking', icon: <Car className={iconCls} /> },
        { id: 'service-electricity', label: 'Electricity', icon: <Zap className={iconCls} /> },
      ],
    },
  ];
}

function isNavActive(activeScreen: WorkspaceScreen, itemId: WorkspaceScreen): boolean {
  if (activeScreen === itemId) return true;
  if (
    itemId === 'properties' &&
    (activeScreen === 'property-detail' || activeScreen === 'floor-detail')
  ) {
    return true;
  }
  return false;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function AppShell({
  activeUser,
  availableUsers,
  activeScreen,
  breadcrumbs,
  pendingProofsCount = 0,
  openTicketsCount = 0,
  onNavigate,
  onOpenProperty,
  onSwitchUser,
  onSignOut,
  children,
}: AppShellProps) {
  const { properties, occupants, getAssignedPropertyIdsForManager } = useJasujaStore();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [servicesExpanded, setServicesExpanded] = useState<boolean>(() =>
    activeScreen.startsWith('service-')
  );

  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeScreen.startsWith('service-')) {
      setServicesExpanded(true);
    }
  }, [activeScreen]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [accountMenuOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const sections = useMemo(
    () => getNavSectionsForRole(activeUser.role, pendingProofsCount, openTicketsCount),
    [activeUser.role, pendingProofsCount, openTicketsCount]
  );
  const allNavItems = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  const groupedAccounts = useMemo(() => {
    const groups: Array<{ label: string; users: UserRecord[] }> = [
      { label: 'Owner · Super Admin', users: availableUsers.filter((u) => u.role === 'builder') },
      { label: 'Property Managers', users: availableUsers.filter((u) => u.role === 'manager') },
      { label: 'Tenants & Shopkeepers', users: availableUsers.filter((u) => u.role === 'tenant') },
      { label: 'Operations Staff', users: availableUsers.filter((u) => u.role === 'staff') },
    ];
    return groups.filter((g) => g.users.length > 0);
  }, [availableUsers]);

  const searchableProperties = useMemo(() => {
    if (activeUser.role === 'builder') return properties;
    if (activeUser.role === 'manager' && activeUser.managerId) {
      const assigned = new Set(getAssignedPropertyIdsForManager(activeUser.managerId));
      return properties.filter((p) => assigned.has(p.id));
    }
    if (activeUser.role === 'tenant' && activeUser.tenantPropertyId) {
      return properties.filter((p) => p.id === activeUser.tenantPropertyId);
    }
    if (activeUser.role === 'staff' && activeUser.staffPropertyIds) {
      const assigned = new Set(activeUser.staffPropertyIds);
      return properties.filter((p) => assigned.has(p.id));
    }
    return [];
  }, [activeUser, properties, getAssignedPropertyIdsForManager]);

  const searchableOccupants = useMemo(() => {
    if (activeUser.role !== 'builder' && activeUser.role !== 'manager') return [];
    const allowedIds = new Set(searchableProperties.map((p) => p.id));
    return occupants.filter((o) => allowedIds.has(o.propertyId));
  }, [activeUser.role, searchableProperties, occupants]);

  const mobileQuickTabs: NavEntry[] =
    activeUser.role === 'builder'
      ? [
          { id: 'dashboard', label: 'CEO', icon: <LayoutDashboard className="w-4 h-4" /> },
          { id: 'properties', label: 'Properties', icon: <Building2 className="w-4 h-4" /> },
          {
            id: 'payment-verifications',
            label: 'Verify',
            icon: <Receipt className="w-4 h-4" />,
            badgeCount: pendingProofsCount,
          },
          {
            id: 'support-tickets',
            label: 'Tickets',
            icon: <MessageSquare className="w-4 h-4" />,
            badgeCount: openTicketsCount,
          },
        ]
      : activeUser.role === 'manager'
        ? [
            { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
            { id: 'properties', label: 'Properties', icon: <Building2 className="w-4 h-4" /> },
            {
              id: 'payment-verifications',
              label: 'Verify',
              icon: <Receipt className="w-4 h-4" />,
              badgeCount: pendingProofsCount,
            },
            {
              id: 'support-tickets',
              label: 'Tickets',
              icon: <MessageSquare className="w-4 h-4" />,
              badgeCount: openTicketsCount,
            },
          ]
        : activeUser.role === 'tenant'
          ? [
              { id: 'dashboard', label: 'My Unit', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'service-electricity', label: 'Power', icon: <Zap className="w-4 h-4" /> },
              {
                id: 'support-tickets',
                label: 'Tickets',
                icon: <MessageSquare className="w-4 h-4" />,
                badgeCount: openTicketsCount,
              },
              { id: 'service-rent-agreement', label: 'Lease PDF', icon: <FileSignature className="w-4 h-4" /> },
            ]
          : [
              { id: 'dashboard', label: 'Shift', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'service-cleaning', label: 'Cleaning', icon: <Sparkles className="w-4 h-4" /> },
              { id: 'service-security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
              { id: 'service-visitor-parking', label: 'Gate', icon: <Car className="w-4 h-4" /> },
            ];

  const q = cmdQuery.trim().toLowerCase();
  const cmdNavMatches = allNavItems.filter((item) => !q || item.label.toLowerCase().includes(q));
  const cmdPropMatches =
    activeUser.role === 'builder' || activeUser.role === 'manager'
      ? searchableProperties.filter(
          (p) => !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
        )
      : [];
  const cmdOccMatches = searchableOccupants.filter(
    (o) => !q || o.displayName.toLowerCase().includes(q) || o.email.toLowerCase().includes(q)
  );

  return (
    <div className="workspace-print-hide workspace-ambient-bg min-h-screen text-[#0F172A] flex">
      {/* Floating Frosted White Glass Left Sidebar Rail */}
      <div className="hidden md:block shrink-0 sticky top-0 h-screen p-3 pr-1.5 z-30">
        <aside
          className={`h-full rounded-[22px] frosted-glass-rail border border-white/85 ring-1 ring-slate-900/[0.06] flex flex-col overflow-hidden transition-all duration-200 ${
            sidebarCollapsed ? 'w-[74px]' : 'w-[254px]'
          }`}
          aria-label="Primary sidebar navigation"
        >
          {/* Brand Header */}
          <div className="h-[62px] px-4 border-b border-slate-200/70 flex items-center justify-between gap-2 shrink-0">
            <JasujaLogo showWordmark={!sidebarCollapsed} size="sm" />
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-8 h-8 inline-flex items-center justify-center rounded-[10px] text-[#64748B] hover:text-[#059669] hover:bg-[#ECFDF5] cursor-pointer transition-colors"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Translucent Custom-Scrolled Navigation */}
          <nav className="flex-1 px-2.5 py-3.5 space-y-4 overflow-y-auto glass-rail-scroll">
            {sections.map((sec) => {
              const isCollapsible = Boolean(sec.collapsible && !sidebarCollapsed);
              const isExpanded = !isCollapsible || servicesExpanded;
              const hasActiveInSection = sec.items.some((item) => isNavActive(activeScreen, item.id));

              return (
                <div key={sec.id} className="space-y-0.5">
                  {sec.title && !sidebarCollapsed && (
                    isCollapsible ? (
                      <button
                        type="button"
                        onClick={() => setServicesExpanded((prev) => !prev)}
                        className={`w-full px-2.5 py-1.5 flex items-center justify-between rounded-[9px] text-[11.5px] font-medium transition-colors cursor-pointer ${
                          !isExpanded && hasActiveInSection
                            ? 'text-[#047857] bg-[#ECFDF5]'
                            : 'text-[#64748B] hover:text-[#0F172A] hover:bg-white/70'
                        }`}
                        aria-expanded={isExpanded}
                      >
                        <span>{sec.title}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            isExpanded ? 'rotate-0' : '-rotate-90'
                          }`}
                        />
                      </button>
                    ) : (
                      <p className="px-2.5 pb-1 pt-0.5 text-[11px] font-medium text-[#64748B]">
                        {sec.title}
                      </p>
                    )
                  )}

                  {isExpanded && (
                    <div className="space-y-0.5">
                      {sec.items.map((item) => {
                        const active = isNavActive(activeScreen, item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onNavigate(item.id)}
                            title={sidebarCollapsed ? item.label : undefined}
                            className={`group w-full min-h-[36px] rounded-[11px] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[13px] font-medium transition-all cursor-pointer ${
                              active
                                ? 'bg-[#059669] text-white shadow-[0_6px_14px_-6px_rgba(5,150,105,0.52),inset_0_1px_0_rgba(255,255,255,0.22)]'
                                : 'text-[#334155] hover:bg-white/85 hover:text-[#047857] hover:shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
                            } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                          >
                            <span className="inline-flex items-center gap-2.5 min-w-0">
                              <span
                                className={`transition-colors ${
                                  active
                                    ? 'text-white'
                                    : 'text-[#64748B] group-hover:text-[#059669]'
                                }`}
                              >
                                {item.icon}
                              </span>
                              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                            </span>

                            {!sidebarCollapsed && Boolean(item.badgeCount && item.badgeCount > 0) && (
                              <span
                                className={`font-mono text-[10.5px] font-semibold tabular-nums px-1.5 py-0.5 rounded-[7px] shrink-0 border ${
                                  active
                                    ? 'bg-white/20 text-white border-white/25'
                                    : 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                                }`}
                              >
                                {item.badgeCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Frosted Glass Sidebar Footer: Install App (auto-hides once installed) + Sign Out */}
          <div className="p-2.5 border-t border-slate-200/70 bg-white/40 space-y-1.5 shrink-0">
            <PWAInstallButton collapsed={sidebarCollapsed} onDarkSidebar={false} />

            <button
              type="button"
              onClick={onSignOut}
              title={sidebarCollapsed ? 'Sign Out' : undefined}
              className={`w-full min-h-[36px] rounded-[11px] px-2.5 flex items-center gap-2.5 text-[12.5px] font-medium text-[#475569] hover:text-[#B91C1C] hover:bg-[#FEF2F2]/85 cursor-pointer transition-colors ${
                sidebarCollapsed ? 'justify-center px-0' : ''
              }`}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>
      </div>

      {/* Main Content Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floating Frosted Glass Top Header Bar */}
        <div className="sticky top-0 z-20 px-4 sm:px-6 pt-3">
          <header className="h-14 rounded-[16px] bg-white/76 backdrop-blur-xl border border-white/85 ring-1 ring-slate-900/[0.05] shadow-[0_6px_20px_-10px_rgba(30,41,59,0.10)] px-4 sm:px-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="md:hidden shrink-0">
                <JasujaLogo showWordmark={false} size="sm" />
              </div>

              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs sm:text-[13.5px] min-w-0 overflow-hidden"
              >
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={`${crumb.label}-${idx}`}>
                      {idx > 0 && (
                        <span className="text-[#CBD5E1] shrink-0" aria-hidden="true">
                          /
                        </span>
                      )}
                      {crumb.onClick && !isLast ? (
                        <button
                          type="button"
                          onClick={crumb.onClick}
                          className="text-[#64748B] hover:text-[#059669] transition-colors truncate cursor-pointer"
                        >
                          {crumb.label}
                        </button>
                      ) : (
                        <span
                          className={`truncate ${
                            isLast ? 'font-semibold text-[#0F172A]' : 'text-[#64748B]'
                          }`}
                        >
                          {crumb.label}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              {/* Quick Command Jump (⌘K) */}
              <button
                type="button"
                onClick={() => {
                  setCmdQuery('');
                  setCmdOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-[10px] border border-[#DCE8E2] bg-white/75 hover:border-[#A7F3D0] hover:bg-white text-xs text-[#64748B] transition-all cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                <span>Quick jump…</span>
                <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[5px] bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[10px] text-[#475569]">
                  <Command className="w-2.5 h-2.5" aria-hidden="true" />K
                </kbd>
              </button>

              {/* Interactive Account Switcher Popover */}
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-[11px] border border-[#DCE8E2] bg-white/85 hover:bg-white hover:border-[#A7F3D0] transition-all cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-[8px] bg-[#059669] text-white font-display text-[11px] font-semibold flex items-center justify-center shrink-0 shadow-[0_2px_6px_rgba(5,150,105,0.28)]">
                    {initialsOf(activeUser.displayName)}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-[#0F172A] leading-tight">
                      {activeUser.displayName}
                    </p>
                    <p className="text-[11px] text-[#64748B] leading-tight max-w-[155px] truncate">
                      {activeUser.roleTitle}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#64748B] transition-transform duration-150 ${
                      accountMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Switch active Jasuja Group account"
                    className="absolute right-0 mt-2 w-72 sm:w-80 rounded-[18px] bg-white/95 backdrop-blur-2xl border border-white/90 ring-1 ring-slate-900/[0.07] shadow-[0_18px_44px_-12px_rgba(15,23,42,0.20)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-slate-200/70 bg-[#F8FAFF]/80">
                      <p className="text-xs font-semibold text-[#0F172A]">
                        Switch {BRAND.name} Workspace
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Preview role-scoped views &amp; permissions
                      </p>
                    </div>

                    <div className="max-h-[340px] overflow-y-auto subtle-scroll p-2 space-y-2.5">
                      {groupedAccounts.map((group) => (
                        <div key={group.label} className="space-y-0.5">
                          <p className="px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                            {group.label}
                          </p>
                          {group.users.map((u) => {
                            const isCurrent = u.id === activeUser.id;
                            return (
                              <button
                                key={u.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={isCurrent}
                                onClick={() => {
                                  onSwitchUser(u.id);
                                  setAccountMenuOpen(false);
                                }}
                                className={`w-full px-2.5 py-2 rounded-[10px] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                                  isCurrent
                                    ? 'bg-[#ECFDF5] text-[#047857]'
                                    : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`w-7 h-7 rounded-[8px] flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                                      isCurrent
                                        ? 'bg-[#059669] text-white'
                                        : 'bg-[#EDF5F0] text-[#334155]'
                                    }`}
                                  >
                                    {initialsOf(u.displayName)}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold truncate">{u.displayName}</p>
                                    <p className="text-[11px] text-[#64748B] truncate">
                                      {u.role === 'tenant'
                                        ? u.occupantType === 'shopkeeper'
                                          ? 'Shopkeeper Portal'
                                          : 'Tenant Portal'
                                        : u.roleTitle}
                                    </p>
                                  </div>
                                </div>
                                {isCurrent && (
                                  <Check className="w-4 h-4 text-[#059669] shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    <div className="p-2 border-t border-slate-200/70 bg-[#F8FAFF]/80">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onSignOut();
                        }}
                        className="w-full px-3 py-2 rounded-[9px] flex items-center gap-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out of {BRAND.name}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Open navigation menu"
                className="md:hidden w-9 h-9 inline-flex items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white/80 text-[#0F172A] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </header>
        </div>

        {/* Mobile Frosted White Glass Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden mx-4 mt-2 rounded-[18px] bg-white/90 backdrop-blur-2xl border border-white/90 ring-1 ring-slate-900/[0.06] shadow-xl px-4 py-4 space-y-4 max-h-[76vh] overflow-y-auto glass-rail-scroll">
            <div className="space-y-4">
              {sections.map((sec) => (
                <div key={sec.id} className="space-y-1.5">
                  {sec.title && (
                    <p className="text-[11px] font-medium text-[#64748B] px-1">
                      {sec.title}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-1.5">
                    {sec.items.map((item) => {
                      const active = isNavActive(activeScreen, item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onNavigate(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`min-h-[40px] px-3 rounded-[11px] flex items-center justify-between gap-2 text-xs font-medium border cursor-pointer ${
                            active
                              ? 'bg-[#059669] text-white border-[#047857]'
                              : 'bg-white/75 text-[#334155] border-[#DCE8E2]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            {item.icon}
                            <span className="truncate">{item.label}</span>
                          </span>
                          {Boolean(item.badgeCount && item.badgeCount > 0) && (
                            <span
                              className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[#ECFDF5] text-[#047857]'
                              }`}
                            >
                              {item.badgeCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200/70 space-y-2">
              <PWAInstallButton onDarkSidebar={false} />
              <Button variant="danger" size="sm" onClick={onSignOut} className="w-full">
                Sign Out
              </Button>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 pb-24 md:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Compact Mobile Frosted Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/88 backdrop-blur-xl border-t border-slate-200/80 grid grid-cols-4 h-16"
        aria-label="Mobile quick navigation"
      >
        {mobileQuickTabs.map((item) => {
          const active = isNavActive(activeScreen, item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                active ? 'text-[#059669]' : 'text-[#64748B]'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[76px]">{item.label}</span>
              {Boolean(item.badgeCount && item.badgeCount > 0) && (
                <span className="absolute top-1.5 right-4 w-4 h-4 rounded-full bg-[#059669] text-white font-mono text-[10px] font-bold flex items-center justify-center">
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quick Command Search Modal (⌘K) */}
      {cmdOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[3px] flex items-start justify-center pt-[12vh] p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Quick command search"
            onClick={() => setCmdOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-[18px] bg-white/95 backdrop-blur-2xl border border-white/90 ring-1 ring-slate-900/[0.08] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-slate-200/70 flex items-center gap-2.5">
                <Search className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to module, property, or occupant…"
                  className="flex-1 text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-transparent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="text-xs font-mono text-[#64748B] px-1.5 py-0.5 rounded border border-[#E2E8F0] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-[55vh] overflow-y-auto subtle-scroll p-2 space-y-3">
                {cmdNavMatches.length > 0 && (
                  <div>
                    <p className="px-3 py-1 text-[11px] font-medium text-[#64748B]">
                      Workspace Modules
                    </p>
                    {cmdNavMatches.slice(0, 7).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          setCmdOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-[10px] flex items-center justify-between gap-2 text-xs font-medium text-[#0F172A] hover:bg-[#ECFDF5] hover:text-[#047857] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        {Boolean(item.badgeCount && item.badgeCount > 0) && (
                          <span className="font-mono text-[11px] font-semibold text-[#059669]">
                            {item.badgeCount} active
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {cmdPropMatches.length > 0 && onOpenProperty && (
                  <div>
                    <p className="px-3 py-1 text-[11px] font-medium text-[#64748B]">
                      Properties
                    </p>
                    {cmdPropMatches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onOpenProperty(p.id);
                          setCmdOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-[10px] flex items-center justify-between gap-2 text-xs text-[#0F172A] hover:bg-[#ECFDF5] hover:text-[#047857] cursor-pointer"
                      >
                        <span className="font-medium">{p.name}</span>
                        <span className="font-mono text-[11px] text-[#64748B]">{p.id}</span>
                      </button>
                    ))}
                  </div>
                )}

                {cmdOccMatches.length > 0 && (
                  <div>
                    <p className="px-3 py-1 text-[11px] font-medium text-[#64748B]">
                      Tenants &amp; Shopkeepers
                    </p>
                    {cmdOccMatches.slice(0, 5).map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          onNavigate('tenants-shopkeepers');
                          setCmdOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-[10px] flex items-center justify-between gap-2 text-xs text-[#0F172A] hover:bg-[#ECFDF5] hover:text-[#047857] cursor-pointer"
                      >
                        <span className="font-medium">{o.displayName}</span>
                        <span className="text-[11px] text-[#64748B] capitalize">
                          {o.occupantType}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
