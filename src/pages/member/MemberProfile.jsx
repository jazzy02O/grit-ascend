import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Save,
  Shield,
  Ticket,
  User,
} from 'lucide-react';
import { calculateAge, TIER_OPTIONS, useGym } from '../../context/GymContext';

const todayMax = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 13);
  return d.toISOString().slice(0, 10);
};

function Banner({ banner, onClose }) {
  if (!banner) return null;
  const isError = banner.type === 'error';
  return (
    <div
      className={`flex items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 text-xs ${
        isError
          ? 'border-red-700/60 bg-red-950/30 text-red-200'
          : 'border-emerald-700/60 bg-emerald-950/30 text-emerald-200'
      }`}
    >
      <span className="flex items-start gap-2">
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <span>{banner.text}</span>
      </span>
      <button
        type="button"
        onClick={onClose}
        className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-white"
      >
        Dismiss
      </button>
    </div>
  );
}

export default function MemberProfile({ onOpenPass }) {
  const {
    activeMember,
    userEmail,
    updateMemberProfile,
    changeMemberPass,
    changePassword,
    changeEmail,
  } = useGym();

  // --- Personal details state ---
  const [fullName, setFullName] = useState(activeMember?.name || '');
  const [phone, setPhone] = useState(activeMember?.phone || '');
  const [gender, setGender] = useState(activeMember?.gender || '');
  const [dob, setDob] = useState(activeMember?.dob || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileBanner, setProfileBanner] = useState(null);

  useEffect(() => {
    setFullName(activeMember?.name || '');
    setPhone(activeMember?.phone || '');
    setGender(activeMember?.gender || '');
    setDob(activeMember?.dob || '');
  }, [activeMember?.name, activeMember?.phone, activeMember?.gender, activeMember?.dob]);

  const computedAge = useMemo(() => calculateAge(dob), [dob]);

  // --- Membership pass state ---
  const currentTierKey = String(activeMember?.tier || 'student').toLowerCase();
  const isPending = String(activeMember?.feeStatus || 'pending').toLowerCase() === 'pending';
  const requestedTierKey = String(activeMember?.requestedTier || '').toLowerCase();
  const [selectedTierKey, setSelectedTierKey] = useState(currentTierKey);
  const [savingPass, setSavingPass] = useState(false);
  const [passBanner, setPassBanner] = useState(null);

  useEffect(() => {
    setSelectedTierKey(requestedTierKey || currentTierKey);
  }, [currentTierKey, requestedTierKey]);

  // --- Password state ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [needsOtp, setNeedsOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordBanner, setPasswordBanner] = useState(null);

  // --- Email state ---
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailBanner, setEmailBanner] = useState(null);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileBanner(null);
    setSavingProfile(true);
    const res = await updateMemberProfile({ fullName, phone, gender, dob });
    setSavingProfile(false);

    if (res?.error) {
      setProfileBanner({ type: 'error', text: res.error.message });
      return;
    }
    setProfileBanner({ type: 'success', text: 'Personal details saved.' });
  };

  const handleChangePass = async () => {
    setPassBanner(null);
    setSavingPass(true);
    const res = await changeMemberPass(selectedTierKey);
    setSavingPass(false);

    if (res?.error) {
      setPassBanner({ type: 'error', text: res.error.message });
      return;
    }

    if (res?.mode === 'updated') {
      setPassBanner({
        type: 'success',
        text: `Pass switched to ${res.tier.label} (Rs. ${res.tier.fee.toLocaleString()}/mo). Pay this amount at the front desk to activate.`,
      });
    } else if (res?.mode === 'requested') {
      setPassBanner({
        type: 'success',
        text: `Request sent for ${res.tier.label} Pass (Rs. ${res.tier.fee.toLocaleString()}/mo). Front desk will update your pass once payment difference is confirmed.`,
      });
    } else {
      setPassBanner({ type: 'success', text: 'Pass selection is up to date.' });
    }
  };

  const handleCancelRequest = async () => {
    setPassBanner(null);
    setSavingPass(true);
    const res = await changeMemberPass(null);
    setSavingPass(false);
    if (res?.error) {
      setPassBanner({ type: 'error', text: res.error.message });
      return;
    }
    setSelectedTierKey(currentTierKey);
    setPassBanner({ type: 'success', text: 'Pass change request cancelled.' });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordBanner(null);

    if (!needsOtp && newPassword !== confirmPassword) {
      setPasswordBanner({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setSavingPassword(true);
    const res = await changePassword({
      currentPassword,
      newPassword,
      otpNonce: needsOtp ? otpCode : undefined,
    });
    setSavingPassword(false);

    if (res?.needsReauthOtp) {
      setNeedsOtp(true);
      setPasswordBanner({
        type: 'success',
        text: `A 6-digit verification code was sent to ${userEmail}. Enter it below to finish updating your password.`,
      });
      return;
    }

    if (res?.error) {
      setPasswordBanner({ type: 'error', text: res.error.message });
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setOtpCode('');
    setNeedsOtp(false);
    setPasswordBanner({ type: 'success', text: 'Password updated successfully.' });
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setEmailBanner(null);
    setSavingEmail(true);
    const res = await changeEmail({ newEmail, currentPassword: emailPassword });
    setSavingEmail(false);

    if (res?.error) {
      setEmailBanner({ type: 'error', text: res.error.message });
      return;
    }

    setNewEmail('');
    setEmailPassword('');
    setEmailBanner({
      type: 'success',
      text: 'Confirmation link sent. Check your inbox to complete the email change.',
    });
  };

  return (
    <div className="space-y-6">
      {/* ==================== 1. PERSONAL DETAILS ==================== */}
      <section className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F]">
        <div className="h-1 w-full bg-red-600" />
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-4">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
                <User className="h-3.5 w-3.5" />
                Personal Info
              </div>
              <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none text-white">
                Profile Details
              </h2>
            </div>
            <span className="rounded-sm border border-zinc-700 bg-zinc-950 px-3 py-1 font-mono text-xs font-bold text-zinc-200">
              {activeMember?.id}
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-5">
            <Banner banner={profileBanner} onClose={() => setProfileBanner(null)} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 0300-1234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                >
                  <option value="">Not specified</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Date of Birth
                  </label>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Age:{' '}
                    <strong className="text-white">
                      {computedAge != null ? `${computedAge} yrs` : '—'}
                    </strong>
                  </span>
                </div>
                <input
                  type="date"
                  min="1920-01-01"
                  max={todayMax()}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white focus:border-red-600 focus:outline-none"
                />
                <p className="mt-1 text-[10px] text-zinc-500">
                  Age is calculated automatically from your date of birth so it stays accurate.
                </p>
              </div>
            </div>

            <div className="flex justify-end border-t border-zinc-800 pt-4">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-60"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Details
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ==================== 2. MEMBERSHIP PASS / TIER ==================== */}
      <section className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
              <Ticket className="h-3.5 w-3.5" />
              Membership Pass
            </div>
            <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none text-white">
              Change Your Pass
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400">
              {isPending
                ? 'Your account is pending activation — switching updates your selected pass and front-desk fee right away.'
                : 'Active passes switch once front desk confirms the new fee, so you never lose current access early.'}
            </p>
          </div>
          {onOpenPass && (
            <button
              type="button"
              onClick={onOpenPass}
              className="rounded-md border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600 hover:text-white"
            >
              Open QR Pass
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4">
          <Banner banner={passBanner} onClose={() => setPassBanner(null)} />

          {requestedTierKey && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-700/60 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-100">
              <span>
                Pending pass change request: <strong>{activeMember.requestedTier} Pass</strong>{' '}
                (awaiting front-desk approval).
              </span>
              <button
                type="button"
                disabled={savingPass}
                onClick={handleCancelRequest}
                className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 underline hover:text-white"
              >
                Cancel Request
              </button>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-3">
            {TIER_OPTIONS.map((tier) => {
              const isCurrent = tier.key === currentTierKey;
              const isSelected = tier.key === selectedTierKey;

              return (
                <button
                  key={tier.key}
                  type="button"
                  onClick={() => setSelectedTierKey(tier.key)}
                  className={`flex flex-col rounded-md border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-red-600 bg-red-600/10'
                      : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-2xl font-extrabold uppercase text-white">
                      {tier.label}
                    </span>
                    {isCurrent && (
                      <span className="rounded-sm border border-emerald-700/70 bg-emerald-950/40 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-300">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-red-500">
                    Rs. {tier.fee.toLocaleString()}/mo
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{tier.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end border-t border-zinc-800 pt-4">
            <button
              type="button"
              disabled={
                savingPass ||
                (isPending && selectedTierKey === currentTierKey) ||
                (!isPending && selectedTierKey === (requestedTierKey || currentTierKey))
              }
              onClick={handleChangePass}
              className="inline-flex items-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingPass && <Loader2 className="h-4 w-4 animate-spin" />}
              {isPending ? 'Update Selected Pass' : 'Request Pass Change'}
            </button>
          </div>
        </div>
      </section>

      {/* ==================== 3. ACCOUNT SECURITY (PASSWORD & EMAIL) ==================== */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
                <KeyRound className="h-3.5 w-3.5" />
                Account Security
              </div>
              <h2 className="font-display mt-1 text-2xl font-extrabold uppercase leading-none text-white">
                Change Password
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="rounded-sm border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-white"
              title={showPasswords ? 'Hide passwords' : 'Show passwords'}
            >
              {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <Banner banner={passwordBanner} onClose={() => setPasswordBanner(null)} />

            {!needsOtp ? (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Current Password
                  </label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    New Password (min 8 characters)
                  </label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Confirm New Password
                  </label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  6-Digit Email Verification Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter OTP from email"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm tracking-widest text-white focus:border-red-600 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-60"
            >
              {savingPassword ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Shield className="h-4 w-4" />
              )}
              {needsOtp ? 'Verify Code & Update Password' : 'Update Password'}
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
          <div className="border-b border-zinc-800 pb-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
              <Mail className="h-3.5 w-3.5" />
              Login Email
            </div>
            <h2 className="font-display mt-1 text-2xl font-extrabold uppercase leading-none text-white">
              Change Email Address
            </h2>
          </div>

          <form onSubmit={handleEmailSubmit} className="mt-5 space-y-4">
            <Banner banner={emailBanner} onClose={() => setEmailBanner(null)} />

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                Current Email
              </label>
              <div className="mt-1.5 rounded-md border border-zinc-800/80 bg-zinc-950/60 px-3 py-2.5 font-mono text-xs text-zinc-300">
                {userEmail || '—'}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                New Email Address
              </label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                Confirm Current Password
              </label>
              <input
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingEmail}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-red-600 disabled:opacity-60"
            >
              {savingEmail && <Loader2 className="h-4 w-4 animate-spin" />}
              Send Email Change Link
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
