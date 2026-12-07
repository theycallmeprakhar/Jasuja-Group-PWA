/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { BRAND } from './config/brand';
import { CompliancePageSlug } from './config/compliancePages';
import { ServiceModuleKey, UserRecord, WorkspaceScreen } from './mock/types';
import { authClient } from './services/authClient';
import { actorToUser, getPortfolio, type PortfolioResponse } from './services/backendApi';
import { JasujaStoreProvider, useJasujaStore } from './state/JasujaStore';
import { LoginView } from './ui-prototype/auth/LoginView';
import { LandingView } from './ui-prototype/landing/LandingView';
import { LegalComplianceView } from './ui-prototype/landing/LegalComplianceView';
import { AppShell, BreadcrumbItem } from './ui-prototype/layout/AppShell';
import { ToastMessage, ToastStack } from './ui-prototype/primitives/Toast';
import { OfflineIndicator } from './ui-prototype/pwa/OfflineIndicator';

const BuilderDashboard = lazy(() => import('./ui-prototype/dashboards/BuilderDashboard').then((module) => ({ default: module.BuilderDashboard })));
const ManagerDashboard = lazy(() => import('./ui-prototype/dashboards/ManagerDashboard').then((module) => ({ default: module.ManagerDashboard })));
const StaffDashboard = lazy(() => import('./ui-prototype/dashboards/StaffDashboard').then((module) => ({ default: module.StaffDashboard })));
const TenantDashboard = lazy(() => import('./ui-prototype/dashboards/TenantDashboard').then((module) => ({ default: module.TenantDashboard })));
const FloorDetailPage = lazy(() => import('./ui-prototype/pages/FloorDetailPage').then((module) => ({ default: module.FloorDetailPage })));
const LandRegistrationPage = lazy(() => import('./ui-prototype/pages/LandRegistrationPage').then((module) => ({ default: module.LandRegistrationPage })));
const PaymentVerificationsPage = lazy(() => import('./ui-prototype/pages/PaymentVerificationsPage').then((module) => ({ default: module.PaymentVerificationsPage })));
const PropertiesPage = lazy(() => import('./ui-prototype/pages/PropertiesPage').then((module) => ({ default: module.PropertiesPage })));
const PropertyDetailPage = lazy(() => import('./ui-prototype/pages/PropertyDetailPage').then((module) => ({ default: module.PropertyDetailPage })));
const PropertyManagersPage = lazy(() => import('./ui-prototype/pages/PropertyManagersPage').then((module) => ({ default: module.PropertyManagersPage })));
const ServicesModulePage = lazy(() => import('./ui-prototype/pages/ServicesModulePage').then((module) => ({ default: module.ServicesModulePage })));
const SubPropertyRegistrationPage = lazy(() => import('./ui-prototype/pages/SubPropertyRegistrationPage').then((module) => ({ default: module.SubPropertyRegistrationPage })));
const SupportTicketsPage = lazy(() => import('./ui-prototype/pages/SupportTicketsPage').then((module) => ({ default: module.SupportTicketsPage })));
const TenantsShopkeepersPage = lazy(() => import('./ui-prototype/pages/TenantsShopkeepersPage').then((module) => ({ default: module.TenantsShopkeepersPage })));

function WorkspacePageLoader() {
  return (
    <div className="space-y-4 animate-pulse" role="status" aria-label="Loading page">
      <div className="h-8 w-56 rounded-lg bg-slate-200" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-28 rounded-2xl bg-slate-100" />
        <div className="h-28 rounded-2xl bg-slate-100" />
        <div className="h-28 rounded-2xl bg-slate-100" />
      </div>
      <div className="h-72 rounded-2xl bg-slate-100" />
      <span className="sr-only">Loading workspace page</span>
    </div>
  );
}

type AppRoute = 'landing' | 'legal' | 'login' | 'workspace';

type LocationState = {
  route: AppRoute;
  screen: WorkspaceScreen;
  legalSlug: CompliancePageSlug;
  propertyId: string | null;
  floorId: string | null;
};

const SCREEN_PATHS: Partial<Record<WorkspaceScreen, string>> = {
  dashboard: '/app/dashboard',
  properties: '/app/properties',
  'land-registration': '/app/land',
  'flat-registration': '/app/units/flats',
  'shop-registration': '/app/units/shops',
  'property-managers': '/app/managers',
  'tenants-shopkeepers': '/app/occupants',
  'payment-verifications': '/app/payments',
  'support-tickets': '/app/tickets',
};

const PATH_SCREENS = new Map(
  Object.entries(SCREEN_PATHS).map(([screen, path]) => [path, screen as WorkspaceScreen]),
);

const LEGAL_SLUGS = new Set<CompliancePageSlug>([
  'dpdp-act', 'privacy-policy', 'maharera-disclosure', 'terms-of-use',
  'grievance-redressal', 'cookie-notice', 'disclaimer',
]);

function parseLocation(pathname = window.location.pathname): LocationState {
  if (pathname === '/login') return { route: 'login', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null };
  const legalMatch = pathname.match(/^\/legal\/([^/]+)$/);
  if (legalMatch && LEGAL_SLUGS.has(legalMatch[1] as CompliancePageSlug)) {
    return { route: 'legal', screen: 'dashboard', legalSlug: legalMatch[1] as CompliancePageSlug, propertyId: null, floorId: null };
  }
  const floorMatch = pathname.match(/^\/app\/properties\/([^/]+)\/floors\/([^/]+)$/);
  if (floorMatch) return { route: 'workspace', screen: 'floor-detail', legalSlug: 'dpdp-act', propertyId: decodeURIComponent(floorMatch[1]), floorId: decodeURIComponent(floorMatch[2]) };
  const propertyMatch = pathname.match(/^\/app\/properties\/([^/]+)$/);
  if (propertyMatch) return { route: 'workspace', screen: 'property-detail', legalSlug: 'dpdp-act', propertyId: decodeURIComponent(propertyMatch[1]), floorId: null };
  const serviceMatch = pathname.match(/^\/app\/services\/([^/]+)$/);
  if (serviceMatch && serviceMatch[1] in SERVICE_SCREEN_MAP) {
    return { route: 'workspace', screen: SERVICE_SCREEN_MAP[serviceMatch[1] as ServiceModuleKey], legalSlug: 'dpdp-act', propertyId: null, floorId: null };
  }
  const screen = PATH_SCREENS.get(pathname);
  if (screen) return { route: 'workspace', screen, legalSlug: 'dpdp-act', propertyId: null, floorId: null };
  return { route: 'landing', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null };
}

function workspacePath(screen: WorkspaceScreen, propertyId?: string | null, floorId?: string | null) {
  if (screen === 'property-detail' && propertyId) return `/app/properties/${encodeURIComponent(propertyId)}`;
  if (screen === 'floor-detail' && propertyId && floorId) return `/app/properties/${encodeURIComponent(propertyId)}/floors/${encodeURIComponent(floorId)}`;
  const service = SCREEN_TO_SERVICE_MAP[screen];
  if (service) return `/app/services/${service}`;
  return SCREEN_PATHS[screen] ?? '/app/dashboard';
}

const BUILDER_ONLY_SCREENS: WorkspaceScreen[] = [
  'land-registration',
  'flat-registration',
  'shop-registration',
  'property-managers',
];

const ADMIN_OR_MANAGER_SCREENS: WorkspaceScreen[] = [
  'tenants-shopkeepers',
  'payment-verifications',
];

const SERVICE_SCREEN_MAP: Record<ServiceModuleKey, WorkspaceScreen> = {
  'rent-agreement': 'service-rent-agreement',
  income: 'service-income',
  cleaning: 'service-cleaning',
  security: 'service-security',
  parking: 'service-parking',
  'property-tax': 'service-property-tax',
  'visitor-parking': 'service-visitor-parking',
  electricity: 'service-electricity',
};

const SCREEN_TO_SERVICE_MAP: Partial<Record<WorkspaceScreen, ServiceModuleKey>> = {
  'service-rent-agreement': 'rent-agreement',
  'service-income': 'income',
  'service-cleaning': 'cleaning',
  'service-security': 'security',
  'service-parking': 'parking',
  'service-property-tax': 'property-tax',
  'service-visitor-parking': 'visitor-parking',
  'service-electricity': 'electricity',
};

const SERVICE_LABELS: Record<ServiceModuleKey, string> = {
  'rent-agreement': 'Rent Agreement',
  income: 'Income',
  cleaning: 'Cleaning',
  security: 'Security',
  parking: 'Parking',
  'property-tax': 'Property Tax',
  'visitor-parking': 'Visitor Parking',
  electricity: 'Electricity',
};

function JasujaAppShell() {
  const { users, properties, floors, services, viewedTicketIds, hydratePortfolio, getAssignedPropertyIdsForManager } = useJasujaStore();

  const initialLocation = useMemo(() => parseLocation(), []);
  const [route, setRoute] = useState<AppRoute>(initialLocation.route);
  const [activeLegalSlug, setActiveLegalSlug] = useState<CompliancePageSlug>(initialLocation.legalSlug);
  const [activeUserId, setActiveUserId] = useState<string>(users[0].id);
  const [authenticatedUser, setAuthenticatedUser] = useState<UserRecord | null>(null);
  const [screen, setScreen] = useState<WorkspaceScreen>(initialLocation.screen);
  const [activePropertyId, setActivePropertyId] = useState<string | null>(initialLocation.propertyId);
  const [activeFloorId, setActiveFloorId] = useState<string | null>(initialLocation.floorId);
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const applyLocation = useCallback((location: LocationState, historyMode: 'push' | 'replace' | 'none' = 'push') => {
    setRoute(location.route);
    setScreen(location.screen);
    setActiveLegalSlug(location.legalSlug);
    setActivePropertyId(location.propertyId);
    setActiveFloorId(location.floorId);
    const path = location.route === 'landing'
      ? '/'
      : location.route === 'login'
        ? '/login'
        : location.route === 'legal'
          ? `/legal/${location.legalSlug}`
          : workspacePath(location.screen, location.propertyId, location.floorId);
    if (historyMode === 'push' && window.location.pathname !== path) window.history.pushState(null, '', path);
    if (historyMode === 'replace' && window.location.pathname !== path) window.history.replaceState(null, '', path);
  }, []);

  useEffect(() => {
    const onPopState = () => applyLocation(parseLocation(), 'none');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyLocation]);

  const handleOpenLegalPage = useCallback((slug: CompliancePageSlug) => {
    applyLocation({ route: 'legal', screen: 'dashboard', legalSlug: slug, propertyId: null, floorId: null });
  }, [applyLocation]);

  const activeUser = useMemo(
    () => authenticatedUser ?? users.find((u) => u.id === activeUserId) ?? users[0],
    [authenticatedUser, users, activeUserId]
  );

  const visiblePropertyIds = useMemo(() => {
    if (activeUser.role === 'builder') {
      return properties.map((p) => p.id);
    }
    if (activeUser.role === 'manager' && activeUser.managerId) {
      return getAssignedPropertyIdsForManager(activeUser.managerId);
    }
    if (activeUser.role === 'tenant' && activeUser.tenantPropertyId) {
      return [activeUser.tenantPropertyId];
    }
    if (activeUser.role === 'staff') {
      return activeUser.staffPropertyIds ?? [];
    }
    return [];
  }, [activeUser, properties, getAssignedPropertyIdsForManager]);

  const visiblePropertySet = useMemo(() => new Set(visiblePropertyIds), [visiblePropertyIds]);

  const scopedPendingProofsCount = useMemo(() => {
    if (activeUser.role !== 'builder' && activeUser.role !== 'manager') return 0;
    return services.paymentProofs.filter(
      (p) => p.status === 'Pending Verification' && visiblePropertySet.has(p.propertyId)
    ).length;
  }, [activeUser.role, services.paymentProofs, visiblePropertySet]);

  const scopedOpenTicketsCount = useMemo(() => {
    if (activeUser.role === 'builder' || activeUser.role === 'manager') {
      return services.supportTickets.filter(
        (t) =>
          t.status === 'Open' &&
          visiblePropertySet.has(t.propertyId) &&
          !viewedTicketIds.has(t.id)
      ).length;
    }
    if (activeUser.role === 'tenant') {
      return services.supportTickets.filter(
        (t) =>
          t.status === 'Replied' &&
          !viewedTicketIds.has(t.id) &&
          (t.raisedByUserId === activeUser.id ||
            (activeUser.tenantUnitId && t.subPropertyId === activeUser.tenantUnitId))
      ).length;
    }
    return 0;
  }, [
    activeUser.role,
    activeUser.id,
    activeUser.tenantUnitId,
    services.supportTickets,
    visiblePropertySet,
    viewedTicketIds,
  ]);

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  // Frontend Role & Scope Route Guard
  useEffect(() => {
    if (route !== 'workspace') return;

    if (activeUser.role !== 'builder') {
      // Block Builder-only screens for Manager, Tenant, and Staff
      if (BUILDER_ONLY_SCREENS.includes(screen)) {
        applyLocation({ route: 'workspace', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null }, 'replace');
        pushToast(
          'Access restricted',
          'Master registration and administration pages are available to Builder — Super Admin only.',
          'warning'
        );
        return;
      }

      // Block Property/Floor directory & admin/manager screens for Tenant and Staff
      if (
        (activeUser.role === 'tenant' || activeUser.role === 'staff') &&
        (screen === 'properties' ||
          screen === 'property-detail' ||
          screen === 'floor-detail' ||
          ADMIN_OR_MANAGER_SCREENS.includes(screen) ||
          (activeUser.role === 'staff' && screen === 'support-tickets'))
      ) {
        applyLocation({ route: 'workspace', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null }, 'replace');
        return;
      }

      // Block unassigned property detail / floor detail access for Managers
      if (
        activeUser.role === 'manager' &&
        (screen === 'property-detail' || screen === 'floor-detail') &&
        activePropertyId &&
        !visiblePropertySet.has(activePropertyId)
      ) {
        applyLocation({ route: 'workspace', screen: 'properties', legalSlug: 'dpdp-act', propertyId: null, floorId: null }, 'replace');
        pushToast(
          'Property outside assigned scope',
          'You can only access properties assigned to your Property Manager account.',
          'warning'
        );
      }

      // Reset property filter if assigned scope changed
      if (propertyFilter !== 'all' && !visiblePropertySet.has(propertyFilter)) {
        setPropertyFilter(visiblePropertyIds.length === 1 ? visiblePropertyIds[0] : 'all');
      } else if (visiblePropertyIds.length === 1 && propertyFilter === 'all') {
        setPropertyFilter(visiblePropertyIds[0]);
      }
    }
  }, [
    route,
    activeUser.role,
    screen,
    activePropertyId,
    visiblePropertySet,
    visiblePropertyIds,
    propertyFilter,
    pushToast,
    applyLocation,
  ]);

  const handleSelectUser = useCallback(
    (userId: string) => {
      const target = users.find((u) => u.id === userId) ?? users[0];
      setActiveUserId(target.id);
      applyLocation({ route: 'workspace', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null });
      if (target.role === 'manager' && target.managerId) {
        const assigned = getAssignedPropertyIdsForManager(target.managerId);
        setPropertyFilter(assigned.length === 1 ? assigned[0] : 'all');
      } else if (target.role === 'tenant' && target.tenantPropertyId) {
        setPropertyFilter(target.tenantPropertyId);
      } else {
        setPropertyFilter('all');
      }
    },
    [users, getAssignedPropertyIdsForManager, applyLocation]
  );

  const handleAuthenticated = useCallback((user: UserRecord, portfolio: PortfolioResponse) => {
    hydratePortfolio(portfolio);
    setAuthenticatedUser(user);
    setActiveUserId(user.id);
    setPropertyFilter('all');
    const requested = parseLocation();
    applyLocation(
      requested.route === 'workspace'
        ? requested
        : { route: 'workspace', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null },
      'replace',
    );
  }, [hydratePortfolio, applyLocation]);

  useEffect(() => {
    let cancelled = false;
    void authClient.getSession().then(async (session) => {
      if (cancelled) return;
      if (!session.data?.user) {
        if (parseLocation().route === 'workspace') {
          applyLocation({ route: 'login', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null }, 'replace');
        }
        return;
      }
      try {
        const portfolio = await getPortfolio();
        if (!cancelled) {
          handleAuthenticated(actorToUser(portfolio.actor, {
            name: session.data.user.name,
            email: session.data.user.email,
          }, portfolio), portfolio);
        }
      } catch {
        // A valid auth session without an organization remains on the public entry flow.
      }
    });
    return () => { cancelled = true; };
  }, [handleAuthenticated, applyLocation]);

  const handleNavigate = useCallback(
    (nextScreen: WorkspaceScreen) => {
      if (activeUser.role !== 'builder' && BUILDER_ONLY_SCREENS.includes(nextScreen)) {
        pushToast(
          'Access restricted',
          'Only Builder — Super Admin can access master registration and manager settings.',
          'warning'
        );
        return;
      }
      if (
        activeUser.role !== 'builder' &&
        activeUser.role !== 'manager' &&
        ADMIN_OR_MANAGER_SCREENS.includes(nextScreen)
      ) {
        pushToast(
          'Access restricted',
          'This operational module is available to Property Managers and Super Admin only.',
          'warning'
        );
        return;
      }
      applyLocation({ route: 'workspace', screen: nextScreen, legalSlug: 'dpdp-act', propertyId: null, floorId: null });
    },
    [activeUser.role, pushToast, applyLocation]
  );

  const handleOpenProperty = useCallback(
    (propertyId: string) => {
      if (activeUser.role === 'manager' && !visiblePropertySet.has(propertyId)) {
        pushToast('Access restricted', 'This property is not assigned to your account.', 'warning');
        return;
      }
      applyLocation({ route: 'workspace', screen: 'property-detail', legalSlug: 'dpdp-act', propertyId, floorId: null });
    },
    [activeUser.role, visiblePropertySet, pushToast, applyLocation]
  );

  const handleOpenFloor = useCallback(
    (propertyId: string, floorId: string) => {
      if (activeUser.role === 'manager' && !visiblePropertySet.has(propertyId)) {
        pushToast('Access restricted', 'This property is not assigned to your account.', 'warning');
        return;
      }
      applyLocation({ route: 'workspace', screen: 'floor-detail', legalSlug: 'dpdp-act', propertyId, floorId });
    },
    [activeUser.role, visiblePropertySet, pushToast, applyLocation]
  );

  const handleOpenService = useCallback((service: ServiceModuleKey, propertyId?: string) => {
    if (propertyId) {
      setPropertyFilter(propertyId);
    }
    applyLocation({ route: 'workspace', screen: SERVICE_SCREEN_MAP[service], legalSlug: 'dpdp-act', propertyId: null, floorId: null });
  }, [applyLocation]);

  // Build Contextual Breadcrumbs
  const breadcrumbs = useMemo<BreadcrumbItem[]>(() => {
    const root: BreadcrumbItem = {
      label: BRAND.name,
      onClick: () => handleNavigate('dashboard'),
    };

    if (screen === 'dashboard') {
      return [root, { label: 'Dashboard' }];
    }
    if (screen === 'properties') {
      return [root, { label: activeUser.role === 'builder' ? 'Properties' : 'Assigned Properties' }];
    }
    if (screen === 'property-detail') {
      const prop = properties.find((p) => p.id === activePropertyId);
      return [
        root,
        {
          label: activeUser.role === 'builder' ? 'Properties' : 'Assigned Properties',
          onClick: () => handleNavigate('properties'),
        },
        { label: prop ? prop.name : 'Property Detail' },
      ];
    }
    if (screen === 'floor-detail') {
      const prop = properties.find((p) => p.id === activePropertyId);
      const fl = floors.find((f) => f.id === activeFloorId);
      return [
        root,
        {
          label: activeUser.role === 'builder' ? 'Properties' : 'Assigned Properties',
          onClick: () => handleNavigate('properties'),
        },
        {
          label: prop ? prop.name : 'Property',
          onClick: activePropertyId ? () => handleOpenProperty(activePropertyId) : undefined,
        },
        { label: fl ? fl.floorName : 'Floor Detail' },
      ];
    }
    if (screen === 'land-registration') {
      return [root, { label: 'Asset Management' }, { label: 'Land Registration' }];
    }
    if (screen === 'flat-registration') {
      return [root, { label: 'Asset Management' }, { label: 'Flat Registration' }];
    }
    if (screen === 'shop-registration') {
      return [root, { label: 'Asset Management' }, { label: 'Shop Registration' }];
    }
    if (screen === 'property-managers') {
      return [root, { label: 'People & Verifications' }, { label: 'Property Managers' }];
    }
    if (screen === 'tenants-shopkeepers') {
      return [root, { label: 'People & Verifications' }, { label: 'Tenants & Shopkeepers' }];
    }
    if (screen === 'payment-verifications') {
      return [root, { label: 'People & Helpdesk' }, { label: 'Payment Verifications' }];
    }
    if (screen === 'support-tickets') {
      return [root, { label: 'Support Tickets' }];
    }

    const activeService = SCREEN_TO_SERVICE_MAP[screen];
    if (activeService) {
      return [root, { label: 'Services' }, { label: SERVICE_LABELS[activeService] }];
    }

    return [root];
  }, [
    screen,
    activeUser.role,
    properties,
    floors,
    activePropertyId,
    activeFloorId,
    handleNavigate,
    handleOpenProperty,
  ]);

  const activeServiceKey = SCREEN_TO_SERVICE_MAP[screen];

  return (
    <>
      {route === 'landing' && (
        <LandingView
          onGoLogin={() => applyLocation({ route: 'login', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null })}
          onQuickEnterBuilder={() => applyLocation({ route: 'login', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null })}
          onOpenLegalPage={handleOpenLegalPage}
        />
      )}

      {route === 'legal' && (
        <LegalComplianceView
          activeSlug={activeLegalSlug}
          onSelectSlug={handleOpenLegalPage}
          onBackLanding={() => {
            applyLocation({ route: 'landing', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null });
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onGoLogin={() => applyLocation({ route: 'login', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null })}
        />
      )}

      {route === 'login' && (
        <LoginView
          onAuthenticated={handleAuthenticated}
          onBackLanding={() => applyLocation({ route: 'landing', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null })}
        />
      )}

      {route === 'workspace' && (
        <AppShell
          activeUser={activeUser}
          availableUsers={authenticatedUser ? [authenticatedUser] : users}
          activeScreen={screen}
          breadcrumbs={breadcrumbs}
          pendingProofsCount={scopedPendingProofsCount}
          openTicketsCount={scopedOpenTicketsCount}
          onNavigate={handleNavigate}
          onOpenProperty={handleOpenProperty}
          onSwitchUser={handleSelectUser}
          onSignOut={() => {
            void authClient.signOut();
            setAuthenticatedUser(null);
            applyLocation({ route: 'login', screen: 'dashboard', legalSlug: 'dpdp-act', propertyId: null, floorId: null }, 'replace');
          }}
        >
          <Suspense fallback={<WorkspacePageLoader />}>
          {screen === 'dashboard' && activeUser.role === 'builder' && (
            <BuilderDashboard
              onNavigate={handleNavigate}
              onOpenProperty={handleOpenProperty}
              onOpenService={handleOpenService}
            />
          )}

          {screen === 'dashboard' && activeUser.role === 'manager' && (
            <ManagerDashboard
              managerName={activeUser.displayName}
              assignedPropertyIds={visiblePropertyIds}
              selectedPropertyFilter={propertyFilter}
              onChangePropertyFilter={setPropertyFilter}
              onOpenProperty={handleOpenProperty}
              onOpenService={handleOpenService}
              onNavigate={handleNavigate}
            />
          )}

          {screen === 'dashboard' && activeUser.role === 'tenant' && (
            <TenantDashboard
              tenantUser={activeUser}
              onNavigate={handleNavigate}
              onToast={pushToast}
            />
          )}

          {screen === 'dashboard' && activeUser.role === 'staff' && (
            <StaffDashboard
              staffUser={activeUser}
              onOpenService={handleOpenService}
              onToast={pushToast}
            />
          )}

          {screen === 'properties' && (
            <PropertiesPage
              role={activeUser.role}
              visiblePropertyIds={visiblePropertyIds}
              onOpenProperty={handleOpenProperty}
              onToast={pushToast}
            />
          )}

          {screen === 'property-detail' && activePropertyId && (
            <PropertyDetailPage
              role={activeUser.role}
              propertyId={activePropertyId}
              onBack={() => handleNavigate('properties')}
              onOpenFloor={handleOpenFloor}
              onOpenService={handleOpenService}
              onToast={pushToast}
            />
          )}

          {screen === 'floor-detail' && activePropertyId && activeFloorId && (
            <FloorDetailPage
              role={activeUser.role}
              propertyId={activePropertyId}
              floorId={activeFloorId}
              onBackToProperty={handleOpenProperty}
              onToast={pushToast}
            />
          )}

          {screen === 'land-registration' && activeUser.role === 'builder' && (
            <LandRegistrationPage
              onOpenProperty={handleOpenProperty}
              onToast={pushToast}
            />
          )}

          {screen === 'flat-registration' && activeUser.role === 'builder' && (
            <SubPropertyRegistrationPage
              unitType="flat"
              onOpenProperty={handleOpenProperty}
              onOpenFloor={handleOpenFloor}
              onToast={pushToast}
            />
          )}

          {screen === 'shop-registration' && activeUser.role === 'builder' && (
            <SubPropertyRegistrationPage
              unitType="shop"
              onOpenProperty={handleOpenProperty}
              onOpenFloor={handleOpenFloor}
              onToast={pushToast}
            />
          )}

          {screen === 'property-managers' && activeUser.role === 'builder' && (
            <PropertyManagersPage
              onOpenProperty={handleOpenProperty}
              onToast={pushToast}
            />
          )}

          {screen === 'tenants-shopkeepers' &&
            (activeUser.role === 'builder' || activeUser.role === 'manager') && (
              <TenantsShopkeepersPage
                activeUser={activeUser}
                visiblePropertyIds={visiblePropertyIds}
                onSwitchUser={handleSelectUser}
                onToast={(tone, title, detail) => pushToast(title, detail, tone)}
              />
            )}

          {screen === 'payment-verifications' &&
            (activeUser.role === 'builder' || activeUser.role === 'manager') && (
              <PaymentVerificationsPage
                activeUser={activeUser}
                visiblePropertyIds={visiblePropertyIds}
                onToast={(tone, title, detail) => pushToast(title, detail, tone)}
              />
            )}

          {screen === 'support-tickets' &&
            (activeUser.role === 'builder' ||
              activeUser.role === 'manager' ||
              activeUser.role === 'tenant') && (
              <SupportTicketsPage
                activeUser={activeUser}
                visiblePropertyIds={visiblePropertyIds}
                onNotify={(title, detail) => pushToast(title, detail, 'success')}
              />
            )}

          {activeServiceKey && (
            <ServicesModulePage
              service={activeServiceKey}
              role={activeUser.role}
              activeUser={activeUser}
              visiblePropertyIds={visiblePropertyIds}
              selectedPropertyFilter={propertyFilter}
              onChangePropertyFilter={setPropertyFilter}
              onToast={pushToast}
            />
          )}
          </Suspense>
        </AppShell>
      )}

      <OfflineIndicator />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </>
  );
}

export default function App() {
  return (
    <JasujaStoreProvider>
      <JasujaAppShell />
    </JasujaStoreProvider>
  );
}

