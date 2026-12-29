import {
  ArrowRight,
  Database,
  GraduationCap,
  Image as ImageIcon,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { NewYearFeastBanner } from './NewYearFeastBanner';
import type { PhotoRecord } from '../types/scrapbook';

interface HeroSectionProps {
  featuredPhotos: PhotoRecord[];
  stats: {
    photosCount: number;
    friendsCount: number;
    messagesCount: number;
  };
  onAddPhoto: () => void;
  onOpenRegister: () => void;
  onInspectPhoto: (photo: PhotoRecord) => void;
}

export function HeroSection({
  featuredPhotos,
  stats,
  onAddPhoto,
  onOpenRegister,
  onInspectPhoto,
}: HeroSectionProps) {
  const { user, signingIn, authError, signInWithGoogle, signOutUser, clearAuthError } =
    useAuth();

  const mainPhoto = featuredPhotos[0];
  const secondaryPhoto = featuredPhotos[1];

  return (
    <section id="top" className="relative pt-10 pb-12 sm:pt-14 sm:pb-16">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <NewYearFeastBanner onOpenRegister={onOpenRegister} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left professional alumni editorial column */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-7">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-amber-300 tracking-wider uppercase">
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Official Alumni Portal · Class of 2010</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-[clamp(2.3rem,4.4vw,3.75rem)] font-bold leading-[1.03] tracking-tight text-white drop-shadow-[0_4px_18px_rgba(2,6,23,0.65)]">
                  Hatadihi High School{' '}
                  <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-300 bg-clip-text text-transparent">
                    2010 Batch
                  </span>
                </h1>
                <p className="font-display text-lg sm:text-xl font-semibold text-cyan-200/95">
                  Friends Forever — Photo Vault &amp; Batch Directory
                </p>
              </div>

              <p className="text-base leading-relaxed text-slate-200/90 max-w-[48ch]">
                Celebrating our school days, lifelong friendships, and reunions. Explore and
                download batch photographs, share notes on the message board, and register in Our
                Friend Database.
              </p>

              {/* Big colorful animated 3D action buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <a
                  href="#gallery"
                  className="btn-3d btn-3d-mustard animate-float-gentle min-h-[54px] inline-flex items-center justify-center gap-2 px-5 py-3 font-bold text-sm rounded-2xl whitespace-nowrap"
                >
                  <ImageIcon className="w-5 h-5" aria-hidden="true" />
                  <span>Gallery ({stats.photosCount})</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="btn-3d btn-3d-teal min-h-[54px] inline-flex items-center justify-center gap-2 px-5 py-3 font-bold text-sm rounded-2xl cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-5 h-5" aria-hidden="true" />
                  <span>Register</span>
                </button>

                <a
                  href="#friends-db"
                  className="btn-3d btn-3d-cobalt min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 font-bold text-sm rounded-2xl whitespace-nowrap"
                >
                  <Database className="w-4 h-4" aria-hidden="true" />
                  <span>Our Friend Database</span>
                </a>

                <button
                  type="button"
                  onClick={onAddPhoto}
                  className="btn-3d btn-3d-coral min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 font-bold text-sm rounded-2xl cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>Add Photo</span>
                </button>
              </div>
            </div>

            {/* Frosted dark glass sign-in card */}
            <div className="glass-dark rounded-2xl p-4 flex flex-col gap-3">
              {user ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Signed in friend'}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full border-2 border-amber-300 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full border-2 border-cyan-300 bg-cyan-500/20 flex items-center justify-center shrink-0">
                        <UserIcon className="w-5 h-5 text-cyan-200" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {user.displayName || 'Alumni Member'}
                      </p>
                      <p className="text-xs text-cyan-200/80">
                        Signed in · Automatic cloud saving active
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="btn-3d btn-3d-white inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">Message Board &amp; Admin Access</p>
                    <p className="text-xs text-slate-300">
                      Anyone can upload photos anytime — sign in only to post notes, heart photos, or manage records.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    disabled={signingIn}
                    className="btn-3d btn-3d-plum inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
                  </button>
                </div>
              )}
              {authError && (
                <div className="flex items-center justify-between gap-2 text-xs text-rose-200 font-medium bg-rose-500/20 border border-rose-400/40 rounded-lg px-3 py-2">
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={clearAuthError}
                    className="underline cursor-pointer whitespace-nowrap"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right 3D tilted framed group photos showcase */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
            {mainPhoto && (
              <button
                type="button"
                onClick={() => onInspectPhoto(mainPhoto)}
                className="sm:col-span-7 hero-frame-3d group relative rounded-2xl bg-white p-3 pb-4 flex flex-col text-left cursor-pointer"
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
                className="sm:col-span-5 hero-frame-3d group relative rounded-2xl bg-white p-3 pb-4 flex flex-col text-left cursor-pointer sm:mt-10"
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

      {/* Royal gold & sapphire divider marquee */}
      <div
        className="mt-12 overflow-hidden border-y border-amber-400/40 bg-gradient-to-r from-[#0f172a]/90 via-[#1e3a8a]/85 to-[#0f172a]/90 backdrop-blur-sm text-amber-300 py-2.5"
        aria-hidden="true"
      >
        <div className="marquee-track font-mono text-xs sm:text-sm font-semibold tracking-wider uppercase gap-8">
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
