import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  PartyPopper,
  QrCode,
  Sparkles,
  UserPlus,
  UtensilsCrossed,
  X,
} from 'lucide-react';

interface NewYearFeastBannerProps {
  onOpenRegister: () => void;
}

const FEAST_TARGET_MS = new Date('2027-01-03T10:00:00+05:30').getTime();
const FEAST_QR_URL = `${import.meta.env.BASE_URL}assets/aistudio/IMG-20261229-WA0000_57b7b224.jpg`;

const SHAYARIS = [
  {
    lines: [
      'Naya saal aaya hai khushiyan lekar hazar,',
      'Hatadihi High School 2010 batch ka bana rahe yun hi pyaar!',
      'Waqt guzar gaya, par yaadein aaj bhi jawan hain,',
      'Dosti humari zindagi ki sabse khoobsurat pehchan hain.',
    ],
    tag: 'Friends Forever · 2010 Batch',
  },
  {
    lines: [
      'Saal badalte rahenge, par dosti nahi badlegi,',
      '2010 batch ki mehfil yun hi sada sajegi!',
      'Naye saal mein mile sabko khushiyan beshumaar,',
      'Happy New Year 2027 mere sabhi jigri yaar.',
    ],
    tag: 'Happy New Year 2027',
  },
  {
    lines: [
      'Kitaabon ke panne aur bench ki wo masti yaad hai,',
      'Aaj bhi apni yaari sabse khaas aur aabad hai!',
      'Chalo mil kar manayein naya saal aur dawat ka tyohaar,',
      'Mubarak ho 2027, dil se sabhi doston ko pyaar.',
    ],
    tag: 'Batch Feast Special',
  },
];

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function getCountdown(): CountdownState {
  const diff = FEAST_TARGET_MS - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, arrived: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function NewYearFeastBanner({ onOpenRegister }: NewYearFeastBannerProps) {
  const [countdown, setCountdown] = useState<CountdownState>(() => getCountdown());
  const [shayariIndex, setShayariIndex] = useState(0);
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setShayariIndex((prev) => (prev + 1) % SHAYARIS.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!qrOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQrOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [qrOpen]);

  const currentShayari = SHAYARIS[shayariIndex];

  const timeTiles = [
    {
      label: 'Days',
      value: pad2(countdown.days),
      gradient: 'from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_6px_0_#92400e]',
    },
    {
      label: 'Hours',
      value: pad2(countdown.hours),
      gradient: 'from-cyan-300 via-cyan-400 to-blue-500 text-slate-950 shadow-[0_6px_0_#1e3a8a]',
    },
    {
      label: 'Minutes',
      value: pad2(countdown.minutes),
      gradient: 'from-rose-400 via-pink-500 to-rose-600 text-white shadow-[0_6px_0_#881337]',
    },
    {
      label: 'Seconds',
      value: pad2(countdown.seconds),
      gradient: 'from-violet-400 via-purple-500 to-indigo-600 text-white shadow-[0_6px_0_#312e81]',
    },
  ];

  return (
    <div className="mb-8 sm:mb-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Happy New Year 2027 Shayari Card */}
      <div className="lg:col-span-6 relative rounded-2xl border-2 border-amber-300/80 bg-gradient-to-br from-[#6d174f] via-[#4c1d95] to-[#1e3a8a] p-4 sm:p-6 shadow-[0_14px_34px_rgba(109,23,79,0.36)] overflow-hidden flex flex-col justify-between gap-4">
        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-amber-200 font-display text-base sm:text-lg font-bold tracking-wide">
            <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Happy New Year 2027</span>
            <PartyPopper className="w-5 h-5 text-rose-200 shrink-0" aria-hidden="true" />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setShayariIndex((prev) => (prev - 1 + SHAYARIS.length) % SHAYARIS.length)
              }
              aria-label="Previous New Year shayari"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShayariIndex((prev) => (prev + 1) % SHAYARIS.length)}
              aria-label="Next New Year shayari"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <blockquote className="relative space-y-1.5 rounded-xl bg-white/10 border border-white/20 px-4 py-3.5">
          {currentShayari.lines.map((line, idx) => (
            <p
              key={`${shayariIndex}-${idx}`}
              className="font-display text-base sm:text-lg font-semibold leading-snug text-white"
            >
              {line}
            </p>
          ))}
        </blockquote>

        <div className="relative flex items-center justify-between gap-3 pt-1">
          <span className="font-mono text-xs font-semibold text-cyan-200">
            — {currentShayari.tag}
          </span>
          <div className="flex items-center gap-1.5" aria-label="Shayari slide indicator">
            {SHAYARIS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setShayariIndex(i)}
                aria-label={`Show shayari ${i + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === shayariIndex ? 'w-6 bg-amber-300' : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Live Countdown Card — Batch Feast Jan 3, 2027 */}
      <div className="lg:col-span-6 relative rounded-2xl border-2 border-cyan-200/80 bg-gradient-to-br from-[#0e7490] via-[#1d4ed8] to-[#5b21b6] p-4 sm:p-6 shadow-[0_14px_34px_rgba(14,116,144,0.36)] overflow-hidden flex flex-col justify-between gap-4">
        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 border-2 border-slate-950 flex items-center justify-center shrink-0 shadow-[0_3px_0_#92400e]">
              <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white leading-tight">
                Batch Feast Countdown
              </h2>
              <p className="font-mono text-xs font-semibold text-cyan-200 flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Sunday · Jan 3, 2027 · 10:00 AM</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="btn-3d btn-3d-mustard inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pay to QR</span>
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="btn-3d btn-3d-teal inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Join Feast</span>
            </button>
          </div>
        </div>

        {countdown.arrived ? (
          <div className="relative rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-400/25 via-rose-400/20 to-cyan-400/25 p-5 text-center">
            <p className="font-display text-2xl sm:text-3xl font-bold text-amber-200">
              Batch Feast Day is Here!
            </p>
            <p className="text-sm font-medium text-white/90 mt-1">
              Welcome Hatadihi High School 2010 Batch — let&apos;s celebrate together!
            </p>
          </div>
        ) : (
          <div
            role="timer"
            aria-live="off"
            aria-label="Countdown to Batch Feast on January 3, 2027"
            className="relative grid grid-cols-4 gap-2 sm:gap-3.5"
          >
            {timeTiles.map((tile) => (
              <div
                key={tile.label}
                className={`rounded-2xl border-2 border-slate-950 bg-gradient-to-b ${tile.gradient} py-2.5 sm:py-4 px-1 sm:px-2 text-center min-w-0`}
              >
                <p className="font-display text-2xl sm:text-4xl font-bold tabular-nums leading-none">
                  {tile.value}
                </p>
                <p className="font-mono text-[9px] sm:text-xs font-bold uppercase tracking-normal sm:tracking-wider mt-1.5 opacity-90 truncate">
                  {tile.label}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="relative flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-200/90">
          <p className="text-center sm:text-left">
            Hatadihi High School 2010 Batch Reunion &amp; Grand Feast — see you all on{' '}
            <span className="font-bold text-amber-300">January 3, 2027</span>!
          </p>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pay to this QR Code</span>
          </button>
        </div>
      </div>

      {qrOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Batch Feast Payment QR Code"
            className="fixed inset-0 z-50 bg-slate-950/82 flex items-center justify-center p-3 sm:p-4"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
            onClick={() => setQrOpen(false)}
          >
            <div
              className="w-full max-w-sm max-h-[92vh] overflow-y-auto rounded-2xl border-2 border-amber-300/70 bg-white shadow-[0_24px_60px_rgba(2,6,23,0.65)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3.5 bg-gradient-to-r from-[#1b1140] via-[#15224c] to-[#0b1736] border-b-2 border-amber-300/50 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-bold text-white leading-tight">
                    Pay for Batch Feast
                  </h3>
                  <p className="font-mono text-[11px] font-semibold text-amber-300 truncate">
                    PhonePe · Partha Sarathi Jena
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  aria-label="Close QR code dialog"
                  className="btn-3d btn-3d-coral w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="rounded-xl border-2 border-slate-200 bg-white p-2 flex items-center justify-center">
                  <img
                    src={FEAST_QR_URL}
                    alt="PhonePe payment QR code for Partha Sarathi Jena"
                    className="w-full max-w-[300px] h-auto rounded-lg object-contain"
                  />
                </div>

                <p className="text-center text-xs sm:text-sm font-medium text-slate-700">
                  Scan &amp; pay using <span className="font-bold text-slate-950">PhonePe</span> or
                  any UPI app.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={FEAST_QR_URL}
                    download="batch-feast-phonepe-qr.jpg"
                    className="btn-3d btn-3d-teal min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Save QR</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setQrOpen(false)}
                    className="btn-3d btn-3d-white min-h-[44px] inline-flex items-center justify-center px-3 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>Close</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
