import React, { useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  ShieldAlert,
  ArrowRight,
  HelpCircle,
  X,
} from 'lucide-react';
import { supabaseService } from '../../services/supabaseService';

export function AuthScreen({ onAuthSuccess, members = [] }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [forgotModalOpen, setForgotModalOpen] = useState(false);

  const handleIdentifierChange = (e) => {
    setIdentifier(e.target.value);
    if (errorMsg) setErrorMsg('');
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (errorMsg) setErrorMsg('');
  };

  const handleResetForm = () => {
    setLoading(false);
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setErrorMsg('Please enter your username or email address.');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    // Safety timeout: Ensure inputs are never permanently locked even if network hangs
    let safetyTimer = setTimeout(() => {
      setLoading(false);
      setErrorMsg('Sign-in request timed out. Please verify your connection and try again.');
    }, 12000);

    try {
      const res = await supabaseService.signInWithUsernameOrEmail(cleanIdentifier, password, members);
      if (safetyTimer) clearTimeout(safetyTimer);

      if (!res.success) {
        const err = res.error?.message || 'Login failed. Please verify your credentials.';
        setErrorMsg(err);
        setLoading(false);
      } else {
        // Successful login
        if (onAuthSuccess) {
          onAuthSuccess(res.session);
        }
        setLoading(false);
      }
    } catch (err) {
      if (safetyTimer) clearTimeout(safetyTimer);
      setErrorMsg(err.message || 'An unexpected authentication error occurred.');
      setLoading(false);
    } finally {
      if (safetyTimer) clearTimeout(safetyTimer);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] dark:bg-[#080E1A] flex flex-col justify-center items-center p-4 selection:bg-[#0B1E38]/20 dark:selection:bg-[#3B82F6]/30 selection:text-current font-sans text-[#0F172A] dark:text-[#F8FAFC]">
      {/* Container matching mobile / tablet app frame */}
      <div className="w-full max-w-[420px] bg-white dark:bg-[#111C2E] rounded-[24px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-xl dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_8px_28px_rgba(0,0,0,0.6)] p-6 sm:p-7 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <img
            src="/logo.png"
            alt="Vessel Wash Logo"
            className="w-16 h-16 rounded-2xl shadow-md mx-auto object-cover border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]"
          />
          <div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Vessel Wash Roster
            </h1>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Automated rotation schedule &amp; daily attendance
            </p>
          </div>
        </div>

        {/* Informative Admin-Managed Notice Banner */}
        <div className="p-3.5 rounded-2xl bg-[#EBF1F8] dark:bg-[#16243B] border border-[#DCE6F2] dark:border-[rgba(148,184,232,0.16)] text-xs text-[#0B1E38] dark:text-[#94A3B8] flex items-start gap-2.5">
          <HelpCircle className="w-4 h-4 text-[#0B1E38] dark:text-[#60A5FA] flex-shrink-0 mt-0.5" />
          <p className="text-[11px] leading-snug">
            <strong className="text-[#0B1E38] dark:text-[#F8FAFC]">Admin-Managed Access:</strong> Member accounts are created by your Administrator. Log in using your assigned username or email.
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-red-500/10 dark:bg-red-500/15 border border-red-500/25 text-red-600 dark:text-red-400 text-xs flex items-start gap-2.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-current flex-shrink-0 mt-0.5" />
            <div className="flex-1 leading-snug">
              <span>{errorMsg}</span>
              {loading && (
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="block mt-1 font-bold underline cursor-pointer"
                >
                  Unlock &amp; retry now
                </button>
              )}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username or Email Field */}
          <div className="space-y-1.5">
            <label htmlFor="login-identifier" className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] block">
              Username or Email
            </label>
            <div className="relative">
              <input
                id="login-identifier"
                type="text"
                required
                disabled={loading}
                value={identifier}
                onChange={handleIdentifierChange}
                placeholder="e.g. arun or member@example.com"
                className="w-full h-11 pl-10 pr-4 text-xs font-medium bg-[#F5F7FA] dark:bg-[#080E1A] rounded-xl border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#475569] dark:placeholder-[#94A3B8] focus:outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] focus:ring-1 focus:ring-[#0B1E38]/20 dark:focus:ring-[#60A5FA]/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                autoComplete="username"
                autoCapitalize="none"
              />
              <User className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3.5 top-3.5 pointer-events-none" />
            </div>
            <span className="text-[10px] text-[#475569] dark:text-[#94A3B8] block">
              Enter either your member username or registered email.
            </span>
          </div>

          {/* Password Field */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] block">
                Password
              </label>
              <button
                type="button"
                disabled={loading}
                onClick={() => setForgotModalOpen(true)}
                className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0B1E38] dark:hover:text-[#F8FAFC] underline cursor-pointer disabled:opacity-50"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                disabled={loading}
                value={password}
                onChange={handlePasswordChange}
                placeholder="Enter password"
                className="w-full h-11 pl-10 pr-10 text-xs font-medium bg-[#F5F7FA] dark:bg-[#080E1A] rounded-xl border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#475569] dark:placeholder-[#94A3B8] focus:outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] focus:ring-1 focus:ring-[#0B1E38]/20 dark:focus:ring-[#60A5FA]/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                autoComplete="current-password"
              />
              <Lock className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3.5 top-3.5 pointer-events-none" />
              <button
                type="button"
                disabled={loading}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors disabled:opacity-50"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-full bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 shadow-[0_3px_8px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_3px_12px_rgba(241,245,249,0.3)] active-scale text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Log In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Footer Info */}
      <div className="text-center mt-4 text-[11px] text-[#475569] dark:text-[#94A3B8]">
        Secured with Supabase Authentication &amp; PostgreSQL RLS
      </div>

      {/* Forgot Password Modal (Admin Controlled) */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm bg-white dark:bg-[#111C2E] rounded-[24px] p-5 border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
              <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC] font-bold text-sm">
                <ShieldAlert className="w-4 h-4 text-[#0B1E38] dark:text-[#60A5FA]" />
                <span>Password Reset Notice</span>
              </div>
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#475569] dark:text-[#94A3B8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              <p>
                <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Password resets are managed directly by Administrators.</strong>
              </p>
              <p>
                To maintain roster integrity and prevent unauthorized changes, self-service password resets are disabled. Please request a temporary password or reset from:
              </p>
              <div className="p-3 rounded-xl bg-[#EBF1F8] dark:bg-[#16243B] border border-[#DCE6F2] dark:border-[rgba(148,184,232,0.16)] text-[#0B1E38] dark:text-[#F8FAFC] font-semibold text-xs space-y-1">
                <div>👑 <strong>Kavipriyan</strong> (Primary Administrator)</div>
                <div className="text-[11px] font-normal text-[#475569] dark:text-[#94A3B8]">or any designated Co-Administrator in your group.</div>
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                Admins can generate a new temporary password for you immediately from the Member Management panel.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setForgotModalOpen(false)}
              className="w-full py-2.5 rounded-full bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] text-xs font-bold shadow-[0_2px_6px_rgba(11,30,56,0.35)] dark:shadow-[0_2px_8px_rgba(241,245,249,0.3)] transition-colors cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
