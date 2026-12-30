import {
  Database,
  GraduationCap,
  Image as ImageIcon,
  MessageSquare,
} from 'lucide-react';
import { NewYearFeastBanner } from './NewYearFeastBanner';
import type { PhotoRecord } from '../types/scrapbook';

interface HeroSectionProps {
  featuredPhotos: PhotoRecord[];
  stats: {
    photosCount: number;
    friendsCount: number;
    messagesCount: number;
  };
  onOpenRegister: () => void;
  onInspectPhoto: (photo: PhotoRecord) => void;
}

export function HeroSection({
  featuredPhotos,
  stats,
  onOpenRegister,
  onInspectPhoto,
}: HeroSectionProps) {
  const mainPhoto = featuredPhotos[0];
  const secondaryPhoto = featuredPhotos[1];

  return (
    <section id="top" className="relative pt-10 pb-12 sm:pt-14 sm:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <NewYearFeastBanner onOpenRegister={onOpenRegister} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left professional alumni editorial column */}
          <div className="lg:col-span-5 flex flex-col justify-center gap-5">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-amber-300 tracking-wider uppercase">
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Official Alumni Portal · Class of 2010</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-[clamp(2.3rem,4.4vw,3.75rem)] font-bold leading-[1.03] tracking-tight text-white drop-shadow-[0_4px_16px_rgba(12,8,34,0.6)]">
                  Hatadihi High School{' '}
                  <span className="bg-gradient-to-r from-amber-200 via-rose-300 to-cyan-200 bg-clip-text text-transparent">
                    2010 Batch
                  </span>
                </h1>
                <p className="font-display text-lg sm:text-xl font-semibold text-amber-200">
                  Friends Forever — Photo Vault &amp; Batch Directory
                </p>
              </div>

              <p className="text-base leading-relaxed text-slate-200/90 max-w-[48ch]">
                Celebrating our school days, lifelong friendships, and reunions. Explore and
                download batch photographs, share notes on the message board, and register in Our
                Friend Database.
              </p>
            </div>
          </div>

          {/* Right 3D tilted framed group photos showcase */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
            {mainPhoto && (
              <button
                type="button"
                onClick={() => onInspectPhoto(mainPhoto)}
                className="sm:col-span-7 hero-frame-3d group relative rounded-2xl bg-gradient-to-br from-amber-50 via-white to-rose-50 p-3 pb-4 flex flex-col text-left cursor-pointer"
              >
                <div className="relative flex-1 min-h-[260px] sm:min-h-[360px] w-full overflow-hidden rounded-xl border-2 border-slate-900 bg-slate-900">
                  <img
                    src={mainPhoto.imageSource}
                    alt={mainPhoto.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none" />
                  <span className="date-stamp absolute bottom-3 right-3 text-xs font-semibold">
                    {mainPhoto.dateTaken}
                  </span>
                </div>
                <div className="pt-3 flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                    {mainPhoto.title}
                  </h2>
                  <span className="text-xs font-mono font-semibold text-cyan-700 whitespace-nowrap shrink-0">
                    {mainPhoto.category}
                  </span>
                </div>
              </button>
            )}

            {secondaryPhoto && (
              <button
                type="button"
                onClick={() => onInspectPhoto(secondaryPhoto)}
                className="sm:col-span-5 hero-frame-3d group relative rounded-2xl bg-gradient-to-br from-cyan-50 via-white to-violet-50 p-3 pb-4 flex flex-col text-left cursor-pointer sm:mt-10"
              >
                <div className="relative flex-1 min-h-[220px] sm:min-h-[270px] w-full overflow-hidden rounded-xl border-2 border-slate-900 bg-slate-900">
                  <img
                    src={secondaryPhoto.imageSource}
                    alt={secondaryPhoto.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none" />
                  <span className="date-stamp absolute bottom-3 right-3 text-xs font-semibold">
                    {secondaryPhoto.dateTaken}
                  </span>
                </div>
                <div className="pt-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                    {secondaryPhoto.title}
                  </h2>
                  <p className="text-xs font-mono text-slate-600 mt-0.5 truncate">
                    {secondaryPhoto.location} · Click to view
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Full-width 3-column animated 3D stat cards */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <a
            href="#gallery"
            className="btn-3d btn-3d-mustard rounded-2xl px-5 py-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold opacity-85">Photo Gallery →</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-0.5">
                {stats.photosCount}
              </p>
            </div>
            <ImageIcon className="w-8 h-8 opacity-85 shrink-0" aria-hidden="true" />
          </a>

          <a
            href="#friends-db"
            className="btn-3d btn-3d-cobalt rounded-2xl px-5 py-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold opacity-90">Our Friend Database →</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-0.5">
                {stats.friendsCount}
              </p>
            </div>
            <Database className="w-8 h-8 opacity-85 shrink-0" aria-hidden="true" />
          </a>

          <a
            href="#messages"
            className="btn-3d btn-3d-plum rounded-2xl px-5 py-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold opacity-90">Message Board →</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-0.5">
                {stats.messagesCount}
              </p>
            </div>
            <MessageSquare className="w-8 h-8 opacity-85 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Vibrant festival rainbow divider marquee */}
      <div
        className="mt-12 overflow-hidden border-y-2 border-slate-950/70 bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400 text-white py-2.5 shadow-[0_6px_18px_rgba(12,8,34,0.3)]"
        aria-hidden="true"
      >
        <div className="marquee-track font-mono text-xs sm:text-sm font-bold tracking-wider uppercase gap-8 drop-shadow-[0_1px_2px_rgba(15,23,42,0.55)]">
          <span>Happy New Year 2027</span>
          <span>·</span>
          <span>Batch Feast · Jan 3, 2027</span>
          <span>·</span>
          <span>Hatadihi High School</span>
          <span>·</span>
          <span>2010 Batch</span>
          <span>·</span>
          <span>Friends Forever</span>
          <span>·</span>
          <span>Photo Gallery</span>
          <span>·</span>
          <span>Our Friend Database</span>
          <span>·</span>
          <span>Happy New Year 2027</span>
          <span>·</span>
          <span>Batch Feast · Jan 3, 2027</span>
          <span>·</span>
          <span>Hatadihi High School</span>
          <span>·</span>
          <span>2010 Batch</span>
          <span>·</span>
          <span>Friends Forever</span>
          <span>·</span>
          <span>Photo Gallery</span>
          <span>·</span>
          <span>Our Friend Database</span>
          <span>·</span>
        </div>
      </div>
    </section>
  );
}
