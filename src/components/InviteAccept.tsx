import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { invitationsApi } from '../api/team';
import { useAuth } from '../auth/AuthContext';
import type { InviteValidation } from '../types';

type PageState = 'loading' | 'ready' | 'invalid' | 'expired' | 'used';

const ERROR_MESSAGES: Record<PageState, string> = {
  loading: '',
  ready: '',
  invalid: 'This invitation link is invalid or has already been used.',
  expired: 'This invitation link has expired. Ask your team admin to resend it.',
  used: 'This invitation has already been accepted.',
};

export default function InviteAccept() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const token = searchParams.get('token') ?? '';

  const [pageState, setPageState] = useState<PageState>('loading');
  const [info, setInfo] = useState<InviteValidation | null>(null);
  const [password, setPassword] = useState('');
  const [submitting, setSub] = useState(false);
  const [formError, setFormError] = useState('');

  // Validate token on mount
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
    setSub(true);
    setFormError('');
    try {
      await invitationsApi.accept(token, password);
      // Cookie is now set — refresh AuthContext then redirect
      await refreshUser();
      navigate('/agents', { replace: true });
    } catch (err: any) {
      setFormError(err.response?.data?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setSub(false);
    }
  };

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (pageState === 'loading') {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <p className="auth-loading">Validating your invitation…</p>
        </div>
      </div>
    );
  }

  // ─── Error states ─────────────────────────────────────────────────────────

  if (pageState !== 'ready') {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Invalid invitation</h2>
          <p className="auth-error-msg">{ERROR_MESSAGES[pageState]}</p>
          <a className="btn btn--secondary" href="/login">Go to login</a>
        </div>
      </div>
    );
  }

  // ─── Accept form ──────────────────────────────────────────────────────────

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Join {info!.orgName}</h2>
        <p className="auth-sub">
          You've been invited as a <strong>{info!.role}</strong>.
          Set a password for <strong>{info!.email}</strong>.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              autoFocus
              placeholder="At least 8 characters"
            />
          </div>

          {formError && <p className="form-error">{formError}</p>}

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={submitting}
          >
            {submitting ? 'Creating account…' : 'Create account & join'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{' '}
          <a href="/login">Log in instead</a>
        </p>
      </div>
    </div>
  );
}
