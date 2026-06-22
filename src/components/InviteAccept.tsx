// src/pages/InviteAccept.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { invitationsApi } from '../api/team';
import { useAuth }        from '../auth/AuthContext';
import type { InviteValidation } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

type PageState = 'loading' | 'ready' | 'invalid' | 'expired' | 'used';

// ─── Constants ────────────────────────────────────────────────────────────────

const ERROR_COPY: Record<'invalid' | 'expired' | 'used', { title: string; body: string }> = {
  invalid: { title: 'Invalid invitation', body: "This invitation link is invalid or doesn't exist." },
  expired: { title: 'Invitation expired', body: 'This invitation link has expired. Ask your team admin to resend it.' },
  used:    { title: 'Already accepted',   body: 'This invitation has already been accepted. Try logging in instead.' },
};

const ROLE_BADGE: Record<string, string> = {
  admin:  'border-blue-500/40 bg-blue-500/10 text-blue-300',
  member: 'border-white/15 bg-white/5 text-gray-400',
};

const inputCls =
  'w-full bg-white/5 border border-white/10 text-gray-200 rounded-lg px-3 py-2.5 text-sm ' +
  'placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-white/20 focus:border-white/20';

const btnPrimary =
  'w-full px-4 py-2.5 text-sm font-medium bg-white text-gray-900 rounded-lg ' +
  'hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

const btnGhost =
  'inline-flex px-4 py-2 text-sm text-gray-300 border border-white/10 rounded-lg ' +
  'hover:border-white/20 hover:text-white transition-colors';

// ─── Card shell — hoisted outside the component so its identity is stable
// across re-renders. Password keystrokes trigger state updates on every
// character; an inline component here would remount the form each time. ─────

function InviteCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0a0f] px-4">
      <div className="w-full max-w-md bg-white/[0.03] border border-white/10 rounded-2xl shadow-2xl p-8">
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
        <div className="flex flex-col items-center gap-3 py-6">
          <div className="w-5 h-5 border-2 border-white/20 border-t-white/70 rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Validating your invitation…</p>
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
              strokeWidth="2" strokeLinecap="round" className="text-red-400">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">{copy.title}</h2>
            <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{copy.body}</p>
          </div>
          <a href="/login" className={`${btnGhost} mt-2`}>Go to login</a>
        </div>
      </InviteCard>
    );
  }

  // ─── Accept form ──────────────────────────────────────────────────────────

  return (
    <InviteCard>
      <h2 className="text-xl font-semibold text-white">Join {info!.orgName}</h2>

      <p className="text-sm text-gray-400 mt-2 mb-6 leading-relaxed">
        You've been invited as{' '}
        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${ROLE_BADGE[info!.role]}`}>
          {info!.role}
        </span>
        {' '}— set a password for{' '}
        <span className="text-gray-200 font-medium">{info!.email}</span>.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-medium text-gray-500 uppercase tracking-wide">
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
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}

        <button type="submit" disabled={submitting} className={btnPrimary}>
          {submitting ? 'Creating account…' : 'Create account & join'}
        </button>
      </form>

      <p className="text-sm text-gray-500 text-center mt-6">
        Already have an account?{' '}
        <a href="/login" className="text-gray-300 hover:text-white font-medium transition-colors">
          Log in instead
        </a>
      </p>
    </InviteCard>
  );
}