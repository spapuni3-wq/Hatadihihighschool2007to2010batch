import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Heart,
  Phone,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { registerMemberWithProfile } from '../lib/scrapbookApi';
import {
  LIMITS,
  type MaritalStatus,
  type MemberProfileRecord,
} from '../types/scrapbook';

interface RegisterModalProps {
  open: boolean;
  existingMembers?: MemberProfileRecord[];
  onClose: () => void;
  onRegistered: (record: MemberProfileRecord) => void;
}

export function RegisterModal({
  open,
  existingMembers = [],
  onClose,
  onRegistered,
}: RegisterModalProps) {
  const submitLockRef = useRef(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>('Unmarried');
  const [childrenCount, setChildrenCount] = useState('0');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<MemberProfileRecord | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSavedRecord(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const trimmedName = name.trim();
  const digits = mobile.replace(/\D/g, '');
  const parsedChildren = Math.max(0, Math.min(20, parseInt(childrenCount, 10) || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) {
      return;
    }
    setError(null);

    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 letters).');
      return;
    }
    if (digits.length < LIMITS.mobileMin || digits.length > LIMITS.mobileMax) {
      setError('Please enter a valid mobile number (7 to 15 digits).');
      return;
    }

    const normName = trimmedName.toLowerCase().replace(/\s+/g, ' ');
    const candidateCode = `FF-${digits.slice(-4).padStart(4, '0')}`;
    const alreadyExists = existingMembers.some(
      (m) =>
        m.displayName.trim().toLowerCase().replace(/\s+/g, ' ') === normName &&
        m.memberCode === candidateCode
    );
    if (alreadyExists) {
      setError('You are already registered in Our Friend Database.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const record = await registerMemberWithProfile({
        displayName: trimmedName,
        mobileNumber: digits,
        maritalStatus,
        childrenCount: maritalStatus === 'Married' ? parsedChildren : 0,
        remarks: remarks.trim(),
      });
      setSavedRecord(record);
      setName('');
      setMobile('');
      setMaritalStatus('Unmarried');
      setChildrenCount('0');
      setRemarks('');
      onRegistered(record);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your registration right now. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  if (savedRecord) {
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reg-success-title"
        className="fixed inset-0 z-50 bg-ink/75 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-sm bg-paper border-2 border-ink rounded-2xl shadow-[6px_6px_0_#1a1824] overflow-hidden text-center"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-gradient-to-r from-teal to-emerald-500 px-5 py-6 border-b-2 border-ink text-white flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-full bg-white text-teal border-2 border-ink flex items-center justify-center shadow-[0_4px_0_#0f5e56]">
              <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
            </div>
            <h2
              id="reg-success-title"
              className="font-display text-2xl font-bold leading-tight"
            >
              Register Successfully!
            </h2>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="bg-white rounded-xl border-2 border-ink p-4 space-y-1.5 text-sm">
              <p className="font-display text-xl font-bold text-ink break-words">
                {savedRecord.displayName}
              </p>
              <p className="font-mono text-xs text-ink-muted">
                Status:{' '}
                <span className="font-bold text-ink">
                  {savedRecord.maritalStatus || 'Unmarried'}
                </span>
                {savedRecord.maritalStatus === 'Married' && (
                  <span>
                    {' '}
                    · Children:{' '}
                    <span className="font-bold text-ink tabular-nums">
                      {savedRecord.childrenCount ?? 0}
                    </span>
                  </span>
                )}
              </p>
              {savedRecord.remarks && (
                <p className="text-xs text-ink/85 pt-1 border-t border-ink/10 break-words">
                  “{savedRecord.remarks}”
                </p>
              )}
            </div>

            <p className="text-xs text-ink-muted">
              Your entry has been saved to Our Friend Database. Mobile number stays private with the admin.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="btn-3d btn-3d-teal flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 font-bold text-sm rounded-xl cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>OK</span>
              </button>
              <a
                href="#friends-db"
                onClick={onClose}
                className="btn-3d btn-3d-cobalt flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 font-bold text-sm rounded-xl"
              >
                <Database className="w-4 h-4" aria-hidden="true" />
                <span>View List</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Register in Our Friend Database"
      className="fixed inset-0 z-50 bg-ink/70 flex items-end sm:items-center justify-center p-0 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-paper border-t-2 sm:border-2 border-ink rounded-t-3xl sm:rounded-2xl sm:shadow-[6px_6px_0_#1a1824]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-teal to-cobalt text-white border-b-2 border-ink flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-mustard text-ink border-2 border-ink flex items-center justify-center shrink-0 shadow-[0_3px_0_#9f6d00]">
              <UserPlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold leading-tight truncate">
                Register
              </h2>
              <p className="text-xs text-white/90 truncate">
                Fill in your details to join Our Friend Database
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration form"
            className="btn-3d btn-3d-white min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className="p-5 sm:p-6"
          style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label htmlFor="reg-name" className="block text-sm font-bold text-ink">
                  Name <span className="text-coral">*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  maxLength={LIMITS.displayNameMax}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-white border-2 border-ink rounded-xl placeholder:text-ink-muted/70"
                />
              </div>

              {/* Mobile Number */}
              <div className="space-y-1.5">
                <label htmlFor="reg-mobile" className="block text-sm font-bold text-ink">
                  Mobile Number <span className="text-coral">*</span>
                </label>
                <div className="relative">
                  <Phone
                    className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-mobile"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={18}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="e.g. 9876543210"
                    autoComplete="tel"
                    className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm font-mono bg-white border-2 border-ink rounded-xl placeholder:text-ink-muted/70"
                  />
                </div>
                <p className="text-[11px] text-ink-muted">
                  Mobile number stays private with the admin. Your name appears in Our Friend Database.
                </p>
              </div>

              {/* Married / Unmarried */}
              <div className="space-y-1.5">
                <span className="block text-sm font-bold text-ink">
                  Marital Status <span className="text-coral">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={maritalStatus === 'Unmarried'}
                    onClick={() => {
                      setMaritalStatus('Unmarried');
                      setChildrenCount('0');
                    }}
                    className={`btn-3d min-h-[46px] rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer ${
                      maritalStatus === 'Unmarried' ? 'btn-3d-cobalt' : 'btn-3d-white'
                    }`}
                  >
                    <Users className="w-4 h-4" aria-hidden="true" />
                    <span>Unmarried</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={maritalStatus === 'Married'}
                    onClick={() => setMaritalStatus('Married')}
                    className={`btn-3d min-h-[46px] rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer ${
                      maritalStatus === 'Married' ? 'btn-3d-coral' : 'btn-3d-white'
                    }`}
                  >
                    <Heart className="w-4 h-4" aria-hidden="true" />
                    <span>Married</span>
                  </button>
                </div>
              </div>

              {/* Number of Children (shown only when Married) */}
              {maritalStatus === 'Married' && (
                <div className="space-y-1.5 rounded-xl bg-peach/60 border-2 border-ink p-3.5">
                  <label htmlFor="reg-children" className="block text-sm font-bold text-ink">
                    Number of Children
                  </label>
                  <input
                    id="reg-children"
                    type="number"
                    min={0}
                    max={20}
                    step={1}
                    inputMode="numeric"
                    value={childrenCount}
                    onChange={(e) => setChildrenCount(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm font-mono font-bold bg-white border-2 border-ink rounded-xl tabular-nums"
                  />
                </div>
              )}

              {/* Remarks About Self (Optional) */}
              <div className="space-y-1.5">
                <label htmlFor="reg-remarks" className="block text-sm font-bold text-ink">
                  Remarks About Self{' '}
                  <span className="font-normal text-xs text-ink-muted">(Optional)</span>
                </label>
                <textarea
                  id="reg-remarks"
                  rows={3}
                  maxLength={LIMITS.remarksMax}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="City, job, favorite memory, or a short hello..."
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border-2 border-ink rounded-xl placeholder:text-ink-muted/70"
                />
                <p className="text-[11px] font-mono text-ink-muted text-right tabular-nums">
                  {remarks.length}/{LIMITS.remarksMax}
                </p>
              </div>

              {error && (
                <p className="px-3.5 py-2.5 rounded-xl bg-peach border-2 border-coral text-xs font-semibold text-ink">
                  {error}
                </p>
              )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-3d btn-3d-teal w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 font-bold text-base rounded-xl cursor-pointer disabled:opacity-60"
            >
              <UserPlus className="w-5 h-5" aria-hidden="true" />
              <span>{submitting ? 'Saving...' : 'Register'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
