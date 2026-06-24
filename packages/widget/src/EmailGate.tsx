import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ButtonWithIcon } from './components/ButtonWithIcon';

interface Props {
  agentId: string;
  agentName: string;
  sessionId: string | null;
  primaryColor: string;
  apiUrl: string;
  onAuthenticated: (token: string, expiresAt: string) => void;
  onClose: () => void;
}

type Step = 'email' | 'otp';

export function EmailGate({
  agentId, sessionId, agentName, primaryColor, apiUrl, onAuthenticated, onClose
}: Props) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const emailRef = useRef<HTMLInputElement>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { emailRef.current?.focus(); }, []);
  useEffect(() => { if (step === 'otp') otpRefs.current[0]?.focus(); }, [step]);

  // Cooldown countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    timerRef.current = setInterval(() => {
      setCooldown((p) => { if (p <= 1) { clearInterval(timerRef.current!); return 0; } return p - 1; });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [cooldown]);

  const startCooldown = () => setCooldown(60);

  // ── Request OTP ──────────────────────────────────────────────────────────

  const requestOtp = async () => {
    if (!email.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${apiUrl}/widget/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId, email }),
      });
      if (!res.ok) {
        const errorMessage =
          res.status === 429
            ? 'Too many attempts. Please wait a minute and try again.'
            : 'We couldn’t send the verification code. Please try again.';

        setError(errorMessage);
        return;
      }
      // Always advance to OTP step regardless — don't leak whether email exists
      setStep('otp');
      startCooldown();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Verify OTP ───────────────────────────────────────────────────────────

  const verifyOtp = async () => {
    const code = otp.join('');
    if (code.length < 6 || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${apiUrl}/widget/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId, email, code, sessionId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Incorrect code. Please try again.');
        setOtp(['', '', '', '', '', '']);
        otpRefs.current[0]?.focus();
        return;
      }
      const { token, expiresAt } = await res.json();
      onAuthenticated(token, expiresAt);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── OTP digit handling ───────────────────────────────────────────────────

  const handleDigit = (i: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[i] = value.slice(-1);
    setOtp(next);
    if (value && i < 5) otpRefs.current[i + 1]?.focus();
    // Auto-submit when all digits entered
    if (value && i === 5) {
      const code = [...next].join('');
      if (code.length === 6) setTimeout(verifyOtp, 50);
    }
  };

  const handleDigitKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    digits.split('').forEach((d, i) => { next[i] = d; });
    setOtp(next);
    const focusIdx = Math.min(digits.length, 5);
    otpRefs.current[focusIdx]?.focus();
    if (digits.length === 6) setTimeout(verifyOtp, 50);
  };

  // ── Shared styles ────────────────────────────────────────────────────────

  const btnStyle = (enabled: boolean): React.CSSProperties => ({
    width: '100%',
    padding: '11px 0',
    borderRadius: 12,
    border: 'none',
    background: enabled ? primaryColor : 'var(--nx-surface)',
    color: enabled ? '#fff' : 'var(--nx-text-muted)',
    fontSize: 14,
    fontWeight: 600,
    cursor: enabled ? 'pointer' : 'not-allowed',
    opacity: enabled ? 1 : 0.55,
    transition: 'background 0.15s, opacity 0.15s',
    fontFamily: 'inherit',
  });

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      role="dialog"
      aria-label={`${agentName} email-gate`}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 16px",
        flexShrink: 0,
        background: "var(--nx-bg)",
        borderBottom: "1px solid var(--nx-border)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: "var(--nx-text)", opacity: 0.4,
          }} />
          <span style={{ color: primaryColor, fontSize: 14, fontWeight: 500 }}>
            {agentName}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <ButtonWithIcon onClick={onClose} type="close" />
        </div>
      </div>

      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>

        {/* Avatar */}
        <div style={{
          width: 52, height: 52,
          borderRadius: 14,
          background: primaryColor,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 22, fontWeight: 700,
          marginBottom: 20,
          boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
        }}>
          {agentName[0].toUpperCase()}
        </div>

        {step === 'email' ? (
          <>
            <h2 style={{
              margin: '0 0 8px', fontSize: 18, fontWeight: 700,
              color: 'var(--nx-text)', textAlign: 'center', letterSpacing: '-0.3px',
            }}>
              Sign in to continue
            </h2>
            <p style={{
              margin: '0 0 28px', fontSize: 13,
              color: 'var(--nx-text-muted)', textAlign: 'center', lineHeight: 1.6,
            }}>
              Enter your work email to receive a verification code.
            </p>

            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                ref={emailRef}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && requestOtp()}
                placeholder="you@company.com"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '11px 14px',
                  border: '1px solid var(--nx-border)',
                  borderRadius: 12,
                  background: 'var(--nx-bg)',
                  color: 'var(--nx-text)',
                  fontSize: 14,
                  outline: 'none',
                  fontFamily: 'inherit',
                }}
              />
              <button
                onClick={requestOtp}
                disabled={!email.trim() || loading}
                style={btnStyle(!!email.trim() && !loading)}
              >
                {loading ? 'Sending…' : 'Send code'}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 style={{
              margin: '0 0 8px', fontSize: 18, fontWeight: 700,
              color: 'var(--nx-text)', textAlign: 'center', letterSpacing: '-0.3px',
            }}>
              Check your email
            </h2>
            <p style={{
              margin: '0 0 28px', fontSize: 13,
              color: 'var(--nx-text-muted)', textAlign: 'center', lineHeight: 1.6,
              maxWidth: 220,
            }}>
              We sent a 6-digit code to <span style={{ color: 'var(--nx-text)', fontWeight: 500 }}>{email}</span>
            </p>

            {/* OTP boxes */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { otpRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigit(i, e.target.value)}
                  onKeyDown={(e) => handleDigitKey(i, e)}
                  onPaste={i === 0 ? handlePaste : undefined}
                  style={{
                    width: 44, height: 52,
                    textAlign: 'center',
                    fontSize: 22, fontWeight: 700,
                    border: `1.5px solid ${digit ? primaryColor : 'var(--nx-border)'}`,
                    borderRadius: 10,
                    background: 'var(--nx-bg)',
                    color: 'var(--nx-text)',
                    outline: 'none',
                    transition: 'border-color 0.15s',
                    fontFamily: 'inherit',
                  }}
                />
              ))}
            </div>

            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={verifyOtp}
                disabled={otp.join('').length < 6 || loading}
                style={btnStyle(otp.join('').length === 6 && !loading)}
              >
                {loading ? 'Verifying…' : 'Verify code'}
              </button>

              <button
                onClick={() => { requestOtp(); setOtp(['', '', '', '', '', '']); }}
                disabled={cooldown > 0 || loading}
                style={{
                  width: '100%', padding: '8px 0',
                  border: 'none', background: 'transparent',
                  color: cooldown > 0 ? 'var(--nx-text-muted)' : primaryColor,
                  fontSize: 13, fontWeight: 500,
                  cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>

            <button
              onClick={() => { setStep('email'); setOtp(['', '', '', '', '', '']); setError(''); }}
              style={{
                marginTop: 4, border: 'none', background: 'transparent',
                color: 'var(--nx-text-muted)', fontSize: 12,
                cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              ← Use a different email
            </button>
          </>
        )}

        {error && (
          <p style={{
            marginTop: 14, fontSize: 12,
            color: 'var(--nx-error)', textAlign: 'center',
          }}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}