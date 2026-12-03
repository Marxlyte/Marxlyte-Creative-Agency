import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { user, loading, error, signInWithGoogle, signInWithCredentials, claimFirstAdmin } = useAdminAuth();

  const [bootstrap, setBootstrap] = useState<{
    needsFirstRunSetup: boolean;
    envPasscodeConfigured: boolean;
    primaryAdminEmail: string;
  } | null>(null);
  const [email, setEmail] = useState('marxlyte@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((d) => {
        setBootstrap(d);
        if (d.primaryAdminEmail) setEmail(d.primaryAdminEmail);
      })
      .catch(() => {});
  }, []);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (bootstrap?.needsFirstRunSetup) {
      if (password.length < 8) {
        setLocalError('Choose an admin password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      const ok = await claimFirstAdmin(email, password);
      if (ok) navigate('/admin', { replace: true });
    } else {
      const ok = await signInWithCredentials(email, password);
      if (ok) navigate('/admin', { replace: true });
    }
  };

  return (
    <div className="pt-28 pb-24 px-6 bg-[#FAF7F2] dark:bg-[#050D1E] min-h-screen flex items-center justify-center">
      <div className="surface-card max-w-md w-full p-8 space-y-6 glow-primary">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#0A1D3B] dark:bg-[#C6972C]/20 border border-[#C6972C]/40 text-[#E2B84B] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
            Marxlyte Admin &amp; CMS Portal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {bootstrap?.needsFirstRunSetup
              ? 'First-run setup: claim the primary administrator account or sign in with Google.'
              : 'Authorized administrators only. All access and CMS updates are logged.'}
          </p>
        </div>

        {(error || localError) && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/40 text-red-700 dark:text-red-300 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{localError || error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={async () => {
            setLocalError(null);
            const ok = await signInWithGoogle();
            if (ok) navigate('/admin', { replace: true });
          }}
          disabled={loading}
          className="w-full py-3.5 px-4 rounded-xl bg-white text-[#0A1D3B] border border-[#E5E0D5] font-bold flex items-center justify-center gap-3 hover:bg-[#FAF7F2] transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-[#9E7416]" />
          )}
          <span>Sign in with Google ({bootstrap?.primaryAdminEmail || 'marxlyte@gmail.com'})</span>
        </button>

        <div className="relative flex items-center py-1">
          <div className="grow border-t border-[#E5E0D5] dark:border-[#1E3563]" />
          <span className="px-3 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
            or credentials
          </span>
          <div className="grow border-t border-[#E5E0D5] dark:border-[#1E3563]" />
        </div>

        <form onSubmit={handleCredentialsSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {bootstrap?.needsFirstRunSetup ? 'Create Admin Password' : 'Password / Passcode'}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white text-sm"
            />
          </div>

          {bootstrap?.needsFirstRunSetup && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Confirm Admin Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white text-sm"
              />
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading
              ? 'Verifying...'
              : bootstrap?.needsFirstRunSetup
                ? 'Claim Admin Access & Enter Dashboard'
                : 'Sign In to Admin Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
