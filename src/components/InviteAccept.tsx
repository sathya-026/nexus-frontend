// src/pages/InviteAccept.tsx
import { Button } from "./ui/Button";
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { invitationsApi } from '../api/team';
import { useAuth }        from '../auth/AuthContext';
import type { InviteValidation } from '../types';
import { Skeleton } from './ui/Skeleton';

// ─── Types ────────────────────────────────────────────────────────────────────

type PageState = 'loading' | 'ready' | 'invalid' | 'expired' | 'used';

// ─── Constants ────────────────────────────────────────────────────────────────

const ERROR_COPY: Record<'invalid' | 'expired' | 'used', { title: string; body: string }> = {
  invalid: { title: 'Invalid invitation', body: "This invitation link is invalid or doesn't exist." },
  expired: { title: 'Invitation expired', body: 'This invitation link has expired. Ask your team admin to resend it.' },
  used:    { title: 'Already accepted',   body: 'This invitation has already been accepted. Try logging in instead.' },
};

const ROLE_BADGE: Record<string, string> = {
  admin:  'border-blue-500/40 bg-blue-500/10 text-blue-300 light:text-blue-700',
  member: 'border-tint/15 bg-tint/5 text-fg-muted',
};

const inputCls =
  'w-full bg-tint/5 border border-tint/10 text-fg rounded-lg px-3 py-2.5 text-sm ' +
  'placeholder:text-fg-subtle focus:outline-none focus:ring-1 focus:ring-tint/20 focus:border-tint/20';

const btnPrimary =
  'w-full px-4 py-2.5 text-sm font-medium bg-fg text-app rounded-lg ' +
  'hover:bg-tint/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

const btnGhost =
  'inline-flex px-4 py-2 text-sm text-fg-secondary border border-tint/10 rounded-lg ' +
  'hover:border-tint/20 hover:text-fg transition-colors';

// ─── Card shell — hoisted outside the component so its identity is stable
// across re-renders. Password keystrokes trigger state updates on every
// character; an inline component here would remount the form each time. ─────

function InviteCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-app px-4">
      <div className="w-full max-w-md bg-surface-raised border border-tint/10 rounded-2xl shadow-2xl p-8">
        {children}
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function InviteAccept() {
  const [searchParams]  = useSearchParams();
  const navigate        = useNavigate();
  const { refreshUser } = useAuth();
  const token           = searchParams.get('token') ?? '';

  const [pageState, setPageState]   = useState<PageState>('loading');
  const [info, setInfo]             = useState<InviteValidation | null>(null);
  const [password, setPassword]     = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError]   = useState('');

  useEffect(() => {
    if (!token) { setPageState('invalid'); return; }

    invitationsApi
      .validate(token)
      .then((data) => { setInfo(data); setPageState('ready'); })
      .catch((err) => {
        const status = err.response?.status;
        if (status === 410) setPageState('expired');
        else if (status === 409) setPageState('used');
        else setPageState('invalid');
      });
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      await invitationsApi.accept(token, password);
      await refreshUser();
      navigate('/agents', { replace: true });
    } catch (err: any) {
      setFormError(err.response?.data?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (pageState === 'loading') {
    return (
      <InviteCard>
        <div className="space-y-5" role="status" aria-label="Validating invitation">
          <div className="space-y-2">
            <Skeleton className="h-6 w-56 max-w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="mx-auto h-4 w-56 max-w-full" />
        </div>
      </InviteCard>
    );
  }

  // ─── Error states ─────────────────────────────────────────────────────────

  if (pageState !== 'ready') {
    const copy = ERROR_COPY[pageState];
    return (
      <InviteCard>
        <div className="flex flex-col items-center text-center gap-4 py-2">
          <div className="w-11 h-11 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" className="text-danger-fg">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-fg">{copy.title}</h2>
            <p className="text-sm text-fg-muted mt-1.5 leading-relaxed">{copy.body}</p>
          </div>
          <a href="/login" className={`${btnGhost} mt-2`}>Go to login</a>
        </div>
      </InviteCard>
    );
  }

  // ─── Accept form ──────────────────────────────────────────────────────────

  return (
    <InviteCard>
      <h2 className="text-xl font-semibold text-fg">Join {info!.orgName}</h2>

      <p className="text-sm text-fg-muted mt-2 mb-6 leading-relaxed">
        You've been invited as{' '}
        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${ROLE_BADGE[info!.role]}`}>
          {info!.role}
        </span>
        {' '}— set a password for{' '}
        <span className="text-fg-secondary font-medium">{info!.email}</span>.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-medium text-fg-muted uppercase tracking-wide">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            autoFocus
            placeholder="At least 8 characters"
            className={inputCls}
          />
        </div>

        {formError && (
          <p className="text-sm text-danger-fg bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}

        <Button variant="unstyled" size="none" type="submit" disabled={submitting} className={btnPrimary}>
          {submitting ? 'Creating account…' : 'Create account & join'}
        </Button>
      </form>

      <p className="text-sm text-fg-muted text-center mt-6">
        Already have an account?{' '}
        <a href="/login" className="text-fg-secondary hover:text-fg font-medium transition-colors">
          Log in instead
        </a>
      </p>
    </InviteCard>
  );
}