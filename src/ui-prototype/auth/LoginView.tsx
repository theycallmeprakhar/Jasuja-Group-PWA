import React, { useState } from 'react';
import { ArrowLeft, Chrome } from 'lucide-react';
import { BRAND } from '../../config/brand';
import type { UserRecord } from '../../mock/types';
import { authClient } from '../../services/authClient';
import { actorToUser, bootstrapOrganization, getPortfolio, type PortfolioResponse } from '../../services/backendApi';
import { Button } from '../primitives/Button';
import { Input } from '../primitives/Input';
import { JasujaLogo } from '../primitives/JasujaLogo';
import { Login3DScene } from '../three/Login3DScene';

export interface LoginViewProps {
  onAuthenticated: (user: UserRecord, portfolio: PortfolioResponse) => void;
  onBackLanding: () => void;
}

export function LoginView({ onAuthenticated, onBackLanding }: LoginViewProps) {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const finishAuthentication = async (identity: { name: string; email: string }, isNew: boolean) => {
    if (isNew) {
      try {
        await bootstrapOrganization({ organizationName: BRAND.name, city: BRAND.city });
      } catch (error) {
        if (!(error instanceof Error) || !error.message.includes('already completed')) throw error;
      }
    }
    const portfolio = await getPortfolio();
    onAuthenticated(actorToUser(portfolio.actor, identity, portfolio), portfolio);
  };

  const handleSubmitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === 'sign-up') {
        const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
        if (result.error) {
          // A previous bootstrap attempt may have created the auth user before organization setup.
          const existing = await authClient.signIn.email({ email: email.trim(), password });
          if (existing.error) throw new Error(result.error.message || 'Unable to create account');
        }
        await finishAuthentication({ name: name.trim(), email: email.trim() }, true);
      } else {
        const result = await authClient.signIn.email({ email: email.trim(), password });
        if (result.error) throw new Error(result.error.message || 'Invalid email or password');
        const session = await authClient.getSession();
        if (!session.data?.user) throw new Error('Unable to load your session');
        await finishAuthentication(
          { name: session.data.user.name, email: session.data.user.email },
          false,
        );
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setNotice(null);
    const result = await authClient.signIn.social({ provider: 'google', callbackURL: window.location.origin });
    if (result.error) setNotice(result.error.message || 'Google sign-in is not configured yet');
  };

  return (
    <div className="min-h-screen workspace-ambient-bg flex flex-col">
      <header className="h-16 bg-white/80 backdrop-blur-xl border-b border-white/90 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />} onClick={onBackLanding}>Back</Button>
          <JasujaLogo size="sm" />
        </div>
        <span className="text-xs text-[#64748B] hidden sm:inline">{BRAND.city}</span>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <section className="lg:col-span-7 relative min-h-[280px] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-[#DCE7E9] overflow-hidden">
          <Login3DScene />
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto max-w-md rounded-[14px] bg-white/95 border border-[#E2E8F0] px-4 py-3 shadow-xs pointer-events-none">
            <p className="text-xs font-semibold text-[#0F172A]">{BRAND.name} · Secure Property Workspace</p>
            <p className="text-xs text-[#475569] mt-0.5">Role-scoped access for builders, managers, tenants and staff</p>
          </div>
        </section>

        <section className="lg:col-span-5 flex flex-col justify-center p-5 sm:p-8 lg:p-10 bg-white">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div>
              <p className="text-xs font-medium text-[#047857]">{BRAND.name}</p>
              <h1 className="font-display text-2xl font-semibold text-[#0F172A] mt-1">{mode === 'sign-in' ? 'Sign in to Workspace' : 'Create the Builder Account'}</h1>
              <p className="text-sm text-[#475569] mt-1">{mode === 'sign-in' ? 'Use your registered work account.' : 'The first account securely initializes the empty organization.'}</p>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              {mode === 'sign-up' ? <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required /> : null}
              <Input label="Work Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
              {notice ? <p role="alert" className="text-xs text-[#B91C1C] font-medium">{notice}</p> : null}
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign In' : 'Create Account'}</Button>
            </form>

            <div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#E2E8F0]" /></div><div className="relative flex justify-center"><span className="bg-white px-3 text-xs text-[#64748B]">or</span></div></div>
            <Button variant="secondary" size="lg" className="w-full" leftIcon={<Chrome className="w-4 h-4" />} onClick={handleGoogle}>Continue with Google</Button>
            <button type="button" className="w-full text-sm font-medium text-[#047857] hover:underline" onClick={() => { setMode((value) => value === 'sign-in' ? 'sign-up' : 'sign-in'); setNotice(null); }}>
              {mode === 'sign-in' ? 'First time? Create the Builder account' : 'Already registered? Sign in'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

