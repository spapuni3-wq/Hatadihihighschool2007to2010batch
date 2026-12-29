import { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  PartyPopper,
  Sparkles,
  UserPlus,
  UtensilsCrossed,
} from 'lucide-react';

interface NewYearFeastBannerProps {
  onOpenRegister: () => void;
}

const FEAST_TARGET_MS = new Date('2027-01-03T10:00:00+05:30').getTime();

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
      <div className="lg:col-span-6 relative rounded-2xl border-2 border-amber-300/60 bg-gradient-to-br from-[#1b1140]/92 via-[#15224c]/92 to-[#0b1736]/92 backdrop-blur-md p-5 sm:p-6 shadow-[0_14px_40px_rgba(245,158,11,0.18)] overflow-hidden flex flex-col justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-44 h-44 rounded-full bg-amber-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 w-40 h-40 rounded-full bg-rose-500/20 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-amber-300 font-display text-base sm:text-lg font-bold tracking-wide">
            <Sparkles className="w-5 h-5 shrink-0 animate-pulse" aria-hidden="true" />
            <span>Happy New Year 2027</span>
            <PartyPopper className="w-5 h-5 text-rose-300 shrink-0" aria-hidden="true" />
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

        <blockquote className="relative space-y-1.5 border-l-4 border-amber-400 pl-4 py-1">
          {currentShayari.lines.map((line, idx) => (
            <p
              key={`${shayariIndex}-${idx}`}
              className="font-display text-base sm:text-lg font-semibold leading-snug text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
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
      <div className="lg:col-span-6 relative rounded-2xl border-2 border-cyan-300/60 bg-gradient-to-br from-[#0b1b3d]/92 via-[#0e2a4a]/92 to-[#161b47]/92 backdrop-blur-md p-5 sm:p-6 shadow-[0_14px_40px_rgba(6,182,212,0.18)] overflow-hidden flex flex-col justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-10 w-44 h-44 rounded-full bg-cyan-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-10 w-44 h-44 rounded-full bg-violet-500/20 blur-3xl"
        />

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

          <button
            type="button"
            onClick={onOpenRegister}
            className="btn-3d btn-3d-teal inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Join Feast</span>
          </button>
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
            className="relative grid grid-cols-4 gap-2.5 sm:gap-3.5"
          >
            {timeTiles.map((tile) => (
              <div
                key={tile.label}
                className={`rounded-2xl border-2 border-slate-950 bg-gradient-to-b ${tile.gradient} py-3 sm:py-4 px-2 text-center`}
              >
                <p className="font-display text-2xl sm:text-4xl font-bold tabular-nums leading-none">
                  {tile.value}
                </p>
                <p className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider mt-1.5 opacity-90">
                  {tile.label}
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="relative text-xs font-medium text-slate-200/90 text-center sm:text-left">
          Hatadihi High School 2010 Batch Reunion &amp; Grand Feast — see you all on{' '}
          <span className="font-bold text-amber-300">January 3, 2027</span>!
        </p>
      </div>
    </div>
  );
}
