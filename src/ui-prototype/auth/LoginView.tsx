import React, { useState } from 'react';
import { ArrowLeft, Chrome } from 'lucide-react';
import { BRAND } from '../../config/brand';
import type { UserRecord } from '../../mock/types';
import { authClient } from '../../services/authClient';
import { actorToUser, getPortfolio, type PortfolioResponse } from '../../services/backendApi';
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
  const [notice, setNotice] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);

  const finishAuthentication = async (identity: { name: string; email: string }) => {
    const portfolio = await getPortfolio();
    onAuthenticated(actorToUser(portfolio.actor, identity, portfolio), portfolio);
  };

  const handleSubmitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === 'sign-up') {
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const result = await authClient.signUp.email({ name: trimmedName, email: trimmedEmail, password });
        if (result.error) {
          // If the account was created earlier before unit assignment, allow signing in with the same credentials.
          const existing = await authClient.signIn.email({ email: trimmedEmail, password });
          if (existing.error) throw new Error(result.error.message || 'Unable to create account');
        }
        try {
          await finishAuthentication({ name: trimmedName, email: trimmedEmail });
        } catch (error) {
          if (error instanceof Error && error.message.includes('No active organization membership')) {
            setNotice({
              tone: 'info',
              text: 'Account created! Ask your Builder or Property Manager to link this email to your flat or shop unit to activate portal access.',
            });
            setMode('sign-in');
            return;
          }
          throw error;
        }
      } else {
        const result = await authClient.signIn.email({ email: email.trim(), password });
        if (result.error) throw new Error(result.error.message || 'Invalid email or password');
        if (!result.data?.user) throw new Error('Unable to load your session');
        try {
          await finishAuthentication({ name: result.data.user.name, email: result.data.user.email });
        } catch (error) {
          if (error instanceof Error && error.message.includes('No active organization membership')) {
            throw new Error('Your account is not linked to a flat or shop unit yet. Please contact your Builder or Property Manager.');
          }
          throw error;
        }
      }
    } catch (error) {
      setNotice({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Authentication failed',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setNotice(null);
    const result = await authClient.signIn.social({ provider: 'google', callbackURL: window.location.origin });
    if (result.error) {
      setNotice({
        tone: 'error',
        text: result.error.message || 'Google sign-in is not configured yet',
      });
    }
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
              <h1 className="font-display text-2xl font-semibold text-[#0F172A] mt-1">{mode === 'sign-in' ? 'Sign in to Workspace' : 'Tenant & Shopkeeper Sign Up'}</h1>
              <p className="text-sm text-[#475569] mt-1">{mode === 'sign-in' ? 'Use your registered account.' : 'Create your portal account using the email linked to your flat or shop.'}</p>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              {mode === 'sign-up' ? <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required /> : null}
              <Input label={mode === 'sign-in' ? 'Work Email' : 'Registered Email'} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
              {notice ? (
                <p role="alert" className={`text-xs font-medium ${notice.tone === 'info' ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
                  {notice.text}
                </p>
              ) : null}
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign In' : 'Create Account'}</Button>
            </form>

            <div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#E2E8F0]" /></div><div className="relative flex justify-center"><span className="bg-white px-3 text-xs text-[#64748B]">or</span></div></div>
            <Button variant="secondary" size="lg" className="w-full" leftIcon={<Chrome className="w-4 h-4" />} onClick={handleGoogle}>Continue with Google</Button>
            <button type="button" className="w-full text-sm font-medium text-[#047857] hover:underline cursor-pointer" onClick={() => { setMode((value) => value === 'sign-in' ? 'sign-up' : 'sign-in'); setNotice(null); }}>
              {mode === 'sign-in' ? 'New tenant or shopkeeper? Sign up' : 'Already registered? Sign in'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
