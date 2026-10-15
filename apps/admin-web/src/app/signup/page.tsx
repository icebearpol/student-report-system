'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { User, Mail, Lock, KeyRound, Eye, EyeOff, ArrowRight, X } from 'lucide-react';
import { adminSignup } from '@/lib/auth';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agree, setAgree] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Your password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError("Your passwords don't match.");
      return;
    }
    if (!agree) {
      setError('Please agree to the Privacy Policy and Terms of Service.');
      return;
    }

    setLoading(true);
    try {
      await adminSignup(name.trim(), email.trim(), password, adminCode.trim());
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Sign-up failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#E8F7FB] px-6 py-10 flex flex-col items-center">
      <Image
        src="/campusfix-full-logo.png"
        width={200}
        height={176}
        alt="CampusFix"
        className="mb-4 h-auto w-[170px] object-contain"
        priority
      />

      <div className="login-card relative z-20 mx-auto w-full max-w-md rounded-[36px] bg-white px-6 pb-8 pt-8 shadow-[0_8px_32px_rgba(10,60,88,0.12)]">
        <div className="mb-6 text-center">
          <h1 className="text-[24px] font-semibold text-[#0A3C58]">Create Admin Account</h1>
          <p className="mt-1 text-[15px] text-[#42474d]">You need the admin access code to register.</p>
        </div>

        <form className="space-y-4" onSubmit={onSubmit}>
          {error && <div className="rounded-lg bg-[#ffdad6] px-4 py-3 text-sm text-[#93000a]">{error}</div>}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#42474d]">Full Name</label>
            <div className="input-field-custom flex h-14 items-center px-4">
              <User className="mr-3 h-5 w-5 shrink-0 text-[#42474d]" />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                type="text"
                placeholder="Your full name"
                className="h-full w-full border-none bg-transparent p-0 text-[#101e21] placeholder:text-[#72787e] focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#42474d]">Admin Email</label>
            <div className="input-field-custom flex h-14 items-center px-4">
              <Mail className="mr-3 h-5 w-5 shrink-0 text-[#42474d]" />
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                type="email"
                placeholder="Admin Email"
                className="h-full w-full border-none bg-transparent p-0 text-[#101e21] placeholder:text-[#72787e] focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#42474d]">Password</label>
            <div className="input-field-custom flex h-14 items-center px-4">
              <Lock className="mr-3 h-5 w-5 shrink-0 text-[#42474d]" />
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                type={showPassword ? 'text' : 'password'}
                placeholder="At least 6 characters"
                className="h-full w-full border-none bg-transparent p-0 text-[#101e21] placeholder:text-[#72787e] focus:outline-none focus:ring-0"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="-mr-2 p-2 text-[#42474d] hover:text-[#0A3C58]">
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#42474d]">Confirm Password</label>
            <div className="input-field-custom flex h-14 items-center px-4">
              <Lock className="mr-3 h-5 w-5 shrink-0 text-[#42474d]" />
              <input
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                type={showConfirm ? 'text' : 'password'}
                placeholder="Repeat your password"
                className="h-full w-full border-none bg-transparent p-0 text-[#101e21] placeholder:text-[#72787e] focus:outline-none focus:ring-0"
              />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="-mr-2 p-2 text-[#42474d] hover:text-[#0A3C58]">
                {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#42474d]">Admin Access Code</label>
            <div className="input-field-custom flex h-14 items-center px-4">
              <KeyRound className="mr-3 h-5 w-5 shrink-0 text-[#42474d]" />
              <input
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                required
                type="password"
                placeholder="Ask the system owner for this code"
                className="h-full w-full border-none bg-transparent p-0 text-[#101e21] placeholder:text-[#72787e] focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 pt-1 text-sm text-[#42474d]">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#c2c7ce]"
            />
            <span>
              I agree to the{' '}
              <button type="button" onClick={() => setTermsOpen(true)} className="font-semibold text-[#0A3C58] underline underline-offset-2">
                Privacy Policy
              </button>{' '}
              and{' '}
              <button type="button" onClick={() => setTermsOpen(true)} className="font-semibold text-[#0A3C58] underline underline-offset-2">
                Terms of Service
              </button>
              .
            </span>
          </label>

          <button
            disabled={loading}
            type="submit"
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0A3C58] to-[#46C3DB] font-semibold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? 'Creating account…' : 'Create Account'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#42474d]">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-[#46C3DB] hover:text-[#0A3C58]">
            Sign In
          </Link>
        </p>
      </div>

      {termsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setTermsOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0A3C58]">Privacy Policy & Terms of Service</h2>
              <button type="button" onClick={() => setTermsOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-80 space-y-4 overflow-y-auto pr-2 text-sm leading-relaxed text-slate-600">
              <div>
                <h3 className="font-semibold text-slate-800">Privacy Policy</h3>
                <p className="mt-1">
                  CampusFix collects the information students provide when creating an account (school email, username,
                  optional student ID) and the reports they submit. Reports marked anonymous hide a student's name from
                  other students, but administrators can see which account sent a report so false or abusive reports can
                  be addressed. Photos and report text are screened by an AI service to detect inappropriate or unrelated
                  submissions, and an administrator makes the final decision. Calls to campus staff made through the app
                  are logged with the caller's account.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Administrator responsibilities</h3>
                <p className="mt-1">
                  Administrators can view reporter identities, photos and messages. This access is only for handling
                  campus reports. Do not share, copy or misuse student information. Report removals, alerts and priority
                  changes are recorded in the activity log.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Terms of Service</h3>
                <p className="mt-1">
                  CampusFix is provided for reporting and tracking campus maintenance, safety and IT issues. Admin
                  accounts are for authorized school personnel only. Misuse of the system may result in the account being
                  removed. This is a student capstone project provided as-is.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTermsOpen(false)}
              className="mt-5 w-full rounded-lg bg-[#0A3C58] py-2.5 text-sm font-medium text-white hover:bg-[#0c4a6c]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}