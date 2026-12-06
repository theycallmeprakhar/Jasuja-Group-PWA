import React, { useState } from 'react';
import { ArrowLeft, Building2, Home, ShieldCheck, Store, Wrench } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { useJasujaStore } from '../../state/JasujaStore';
import { Button } from '../primitives/Button';
import { Input } from '../primitives/Input';
import { JasujaLogo } from '../primitives/JasujaLogo';
import { Login3DScene } from '../three/Login3DScene';

export interface LoginViewProps {
  onSelectUser: (userId: string) => void;
  onBackLanding: () => void;
}

export function LoginView({ onSelectUser, onBackLanding }: LoginViewProps) {
  const { users, properties, subProperties, getAssignedPropertyIdsForManager } = useJasujaStore();
  const builderUser = users.find((u) => u.role === 'builder') ?? users[0];
  const managerUsers = users.filter((u) => u.role === 'manager');
  const tenantUsers = users.filter((u) => u.role === 'tenant');
  const staffUsers = users.filter((u) => u.role === 'staff');

  const [email, setEmail] = useState(builderUser.email);
  const [password, setPassword] = useState('••••••••••••');
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = users.find(
      (u) => u.email.trim().toLowerCase() === email.trim().toLowerCase()
    );
    if (matched) {
      onSelectUser(matched.id);
      return;
    }
    setNotice('Demonstration sign-in: opening Builder — Super Admin executive workspace.');
    onSelectUser(builderUser.id);
  };

  return (
    <div className="min-h-screen workspace-ambient-bg flex flex-col">
      {/* Clean frosted top bar */}
      <header className="h-16 bg-white/80 backdrop-blur-xl border-b border-white/90 ring-1 ring-slate-900/[0.05] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            onClick={onBackLanding}
          >
            Back
          </Button>
          <JasujaLogo size="sm" />
        </div>
        <span className="text-xs text-[#64748B] hidden sm:inline">{BRAND.city}</span>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Interactive 3D Architectural Maquette */}
        <section className="lg:col-span-7 relative min-h-[280px] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-[#DCE7E9] overflow-hidden bg-transparent">
          <Login3DScene />
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto max-w-md rounded-[14px] bg-white/95 border border-[#E2E8F0] px-4 py-3 shadow-xs pointer-events-none">
            <p className="text-xs font-semibold text-[#0F172A]">
              {BRAND.name} · Jasuja Crest Architectural Preview
            </p>
            <p className="text-xs text-[#475569] mt-0.5">
              Executive CEO, Property Manager, Tenant &amp; Facility Staff portals
            </p>
          </div>
        </section>

        {/* Right: Role Sign-In Panel (All 4 Jasuja Group Portals) */}
        <section className="lg:col-span-5 flex flex-col justify-center p-5 sm:p-8 lg:p-10 bg-white overflow-y-auto">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div>
              <p className="text-xs font-medium text-[#047857]">{BRAND.name}</p>
              <h1 className="font-display text-2xl font-semibold text-[#0F172A] mt-1">
                Sign in to Workspace
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                Enter any demo portal below to explore role-scoped analytics, visual graphs, and
                printable PDF reports.
              </p>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              <Input
                label="Work Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              {notice && <p className="text-xs text-[#047857] font-medium">{notice}</p>}

              <Button type="submit" variant="primary" size="lg" className="w-full">
                Continue to Workspace
              </Button>
            </form>

            {/* Quick Demonstration Role Selection (4 Role Portals) */}
            <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
              <p className="text-xs font-semibold text-[#475569]">
                Quick Access · {BRAND.name} Portals
              </p>

              {/* 1. Builder — Super Admin (CEO Owner) */}
              <button
                type="button"
                onClick={() => onSelectUser(builderUser.id)}
                className="w-full rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5]/60 hover:border-[#059669] hover:bg-[#ECFDF5] p-3 text-left transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                    <Building2 className="w-4 h-4 text-[#059669]" aria-hidden="true" />
                    <span>Builder — Super Admin (CEO)</span>
                  </span>
                  <span className="text-xs font-semibold text-[#047857]">Enter</span>
                </div>
                <p className="text-xs text-[#475569] mt-0.5">
                  {builderUser.displayName} · Executive analytics, portfolio governance &amp; PDF reports
                </p>
              </button>

              {/* 2. Property Managers */}
              <div className="grid grid-cols-1 gap-2">
                {managerUsers.map((mgr) => {
                  const assignedCount = mgr.managerId
                    ? getAssignedPropertyIdsForManager(mgr.managerId).length
                    : 0;
                  return (
                    <button
                      key={mgr.id}
                      type="button"
                      onClick={() => onSelectUser(mgr.id)}
                      className="w-full rounded-[12px] border border-[#DCE8E2] bg-[#F8FAFC] hover:border-[#059669] hover:bg-[#ECFDF5]/60 p-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                          <ShieldCheck className="w-4 h-4 text-[#059669]" aria-hidden="true" />
                          <span>Property Manager · {mgr.displayName}</span>
                        </span>
                        <span className="font-mono-num text-[11px] text-[#64748B]">
                          {assignedCount} {assignedCount === 1 ? 'property' : 'properties'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 3. Tenants & Shopkeepers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {tenantUsers.map((t) => {
                  const u = subProperties.find((sp) => sp.id === t.tenantUnitId);
                  const p = properties.find((pr) => pr.id === t.tenantPropertyId);
                  const isShopkeeper = t.occupantType === 'shopkeeper';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectUser(t.id)}
                      className="rounded-[12px] border border-[#E2E8F0] bg-white hover:border-[#047857] hover:bg-[#ECFDF5]/40 p-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                        {isShopkeeper ? (
                          <Store className="w-3.5 h-3.5 text-[#047857] shrink-0" aria-hidden="true" />
                        ) : (
                          <Home className="w-3.5 h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {isShopkeeper ? 'Shopkeeper Portal' : 'Tenant Portal'}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#334155] truncate mt-0.5">
                        {t.displayName}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {u ? `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber}` : ''} ·{' '}
                        {p?.name ?? ''}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* 4. Facility & Security Staff */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {staffUsers.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectUser(s.id)}
                    className="rounded-[12px] border border-[#E2E8F0] bg-white hover:border-[#047857] hover:bg-[#ECFDF5]/40 p-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                      <Wrench className="w-3.5 h-3.5 text-[#047857] shrink-0" aria-hidden="true" />
                      <span className="truncate">Operations Staff</span>
                    </div>
                    <p className="text-[11px] font-medium text-[#334155] truncate mt-0.5">
                      {s.displayName}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {s.staffDepartment ?? 'Site Operations'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
