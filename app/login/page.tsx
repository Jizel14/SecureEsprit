'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { TweaksPanel } from '@/components/TweaksPanel';

const ROLES = ['admin', 'ops', 'audit'] as const;
type Role = typeof ROLES[number];

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>('admin');
  const [otp, setOtp] = useState(['3', '4', '0', '1', '', '']);
  const [signing, setSigning] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleOtpChange = (i: number, v: string) => {
    const next = [...otp];
    next[i] = v.slice(-1);
    setOtp(next);
    if (v && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleSignIn = () => {
    setSigning(true);
    setTimeout(() => router.push('/dashboard'), 600);
  };

  return (
    <>
      <section
        className="login-wrap"
        data-screen-label="Login"
        style={{
          minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr', overflow: 'hidden',
        }}
      >
        <div
          className="login-side"
          style={{
            position: 'relative', padding: '36px 48px',
            background: 'radial-gradient(800px 600px at 70% 30%, rgba(16,185,129,0.18), transparent 60%), radial-gradient(600px 500px at 30% 80%, rgba(34,211,238,0.14), transparent 60%), var(--bg-1)',
            borderRight: '1px solid var(--line)', overflow: 'hidden', display: 'flex', flexDirection: 'column',
          }}
        >
          <div
            style={{
              position: 'absolute', inset: 0,
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
              maskImage: 'radial-gradient(ellipse at 70% 50%, #000 30%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(ellipse at 70% 50%, #000 30%, transparent 75%)',
            }}
          />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="brand-mark"></span>
            <span className="brand-word">ESPRIT<span className="sep">·</span><span className="sub">Secure &amp; Green Campus</span></span>
          </div>
          <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <span className="h-tag" style={{ alignSelf: 'flex-start' }}>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: 'var(--primary)', boxShadow: '0 0 8px var(--primary)' }}></span>
              BACK-OFFICE GATEWAY
            </span>
            <h2 style={{ fontSize: 42, fontWeight: 600, letterSpacing: '-0.02em', margin: '18px 0 16px 0', maxWidth: 520, lineHeight: 1.05 }}>
              Authenticate to enter the campus operations console.
            </h2>
            <p style={{ color: 'var(--text-2)', maxWidth: 480, fontSize: 15 }}>
              Single Sign-On is enforced for the front office. Operators with privileged scopes will be redirected to <span className="mono" style={{ color: 'var(--accent)' }}>/admin</span> after a second factor.
            </p>
            <div className="grid grid-3" style={{ marginTop: 36, maxWidth: 520, gap: 18, borderTop: '1px solid var(--line)', paddingTop: 22 }}>
              <div><div className="label">SSO</div><div className="mono" style={{ fontSize: 18 }}>SAML 2.0</div></div>
              <div><div className="label">2FA</div><div className="mono" style={{ fontSize: 18 }}>TOTP</div></div>
              <div><div className="label">VPN</div><div className="mono" style={{ fontSize: 18 }}>WireGuard</div></div>
            </div>
          </div>
          <div style={{ position: 'relative', zIndex: 1, fontSize: 11, color: 'var(--text-3)' }}>© ESPRIT University · Hackathon edition · v 1.0.0-beta</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 36 }}>
          <div
            className="login-card"
            style={{
              width: 380, padding: 28, borderRadius: 16,
              background: 'linear-gradient(180deg, rgba(15,23,42,0.6), rgba(2,6,23,0.6))',
              border: '1px solid var(--line)', backdropFilter: 'blur(14px)',
              boxShadow: '0 24px 48px -16px rgba(0,0,0,0.6)',
              opacity: signing ? 0.4 : 1, transform: signing ? 'scale(0.98)' : 'scale(1)',
              transition: 'opacity .3s, transform .3s',
            }}
          >
            <h3 style={{ margin: '0 0 6px 0', fontSize: 22, fontWeight: 600, letterSpacing: '-0.01em' }}>Sign in</h3>
            <div style={{ color: 'var(--text-2)', marginBottom: 22, fontSize: 13 }}>Use your campus directory account to access the operations console.</div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '6px 0 16px 0', fontSize: 12 }}>
              <span className="label">Role</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {ROLES.map(r => (
                  <button
                    key={r}
                    onClick={() => setRole(r)}
                    style={{
                      padding: '6px 12px', borderRadius: 8, fontSize: 11, cursor: 'pointer',
                      background: role === r ? 'rgba(16,185,129,0.10)' : 'rgba(255,255,255,0.03)',
                      color: role === r ? 'var(--primary-soft)' : 'var(--text)',
                      border: role === r ? '1px solid rgba(16,185,129,0.30)' : '1px solid var(--line)',
                      textTransform: 'capitalize',
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <Field label="University ID">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
              <input placeholder="o.benali@esprit.tn" autoComplete="username" />
            </Field>
            <Field label="Password">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              <input type="password" placeholder="•••••••••" autoComplete="current-password" />
            </Field>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '6px 0 16px 0', fontSize: 12 }}>
              <label className="muted" style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12 }}>
                <input type="checkbox" defaultChecked style={{ accentColor: 'var(--primary)' }} /> Remember this device
              </label>
              <a href="#" style={{ color: 'var(--accent)' }}>Forgot?</a>
            </div>

            <div className="label" style={{ marginBottom: 6 }}>Second factor · TOTP</div>
            <div style={{ display: 'flex', gap: 8, margin: '0 0 14px 0' }}>
              {otp.map((v, i) => (
                <input
                  key={i}
                  ref={el => { otpRefs.current[i] = el; }}
                  maxLength={1}
                  value={v}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  style={{
                    width: 46, height: 46, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 18,
                    background: 'rgba(2,6,23,0.6)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--text)',
                  }}
                />
              ))}
            </div>

            <button
              className="btn primary"
              onClick={handleSignIn}
              style={{ width: '100%', justifyContent: 'center', padding: 12, fontSize: 14 }}
            >
              Sign in &amp; enter back-office →
            </button>

            <div
              style={{
                display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 10, alignItems: 'center',
                padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--line)', fontSize: 11, marginTop: 14,
              }}
            >
              <span style={{ width: 24, height: 24, borderRadius: 6, background: 'rgba(34,211,238,0.10)', border: '1px solid rgba(34,211,238,0.25)', color: 'var(--accent)', display: 'grid', placeItems: 'center' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l8 3v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6l8-3z" /></svg>
              </span>
              <span className="muted">Last session · <span className="mono">158.108.42.17</span> · Tunis · 47 min ago</span>
              <span className="chip ok"><span className="dot"></span>secure</span>
            </div>

            <div style={{ fontSize: 11, color: 'var(--text-3)', textAlign: 'center', marginTop: 14 }}>
              Front-office is read-only · operators land on <span className="mono">/admin</span>
            </div>
          </div>
        </div>
      </section>
      <TweaksPanel />
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
      <label style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-3)' }}>{label}</label>
      <div className="input" style={{ padding: '11px 12px' }}>
        {children}
      </div>
    </div>
  );
}
