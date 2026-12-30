import { useState } from 'react';
import {
  Database,
  GraduationCap,
  Image as ImageIcon,
  Menu,
  Phone,
  Plus,
  Shield,
  UserPlus,
  X,
} from 'lucide-react';

interface NavbarProps {
  onAddPhoto: () => void;
  onOpenAdmin: () => void;
  onOpenRegister: () => void;
  photosCount: number;
  friendsCount: number;
  isAdmin: boolean;
}

export function Navbar({
  onAddPhoto,
  onOpenAdmin,
  onOpenRegister,
  photosCount,
  friendsCount,
  isAdmin,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/20 bg-gradient-to-r from-[#1a1040] via-[#132559] to-[#2e104d] shadow-[0_8px_28px_rgba(12,8,34,0.48)]">
      <div className="h-1 w-full rainbow-bar" aria-hidden="true" />
      {/* Compact gold-accented developer credit bar */}
      <div className="bg-gradient-to-r from-[#2e104d] via-[#1e1b5c] to-[#0f3c5c] border-b border-amber-300/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
          <span className="font-medium tracking-wide text-amber-200 truncate">
            Developed by Soumyaranjan Sahu (7008424759)
          </span>
          <a
            href="tel:7008424759"
            className="hidden sm:inline-flex items-center gap-1.5 font-mono text-cyan-200 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Phone className="w-3 h-3" aria-hidden="true" />
            <span>Call Developer</span>
          </a>
        </div>
      </div>

      {/* Main institutional navigation row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 md:h-[70px] flex items-center justify-between gap-3">
        <a
          href="#top"
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 group shrink-0"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 text-slate-950 border-2 border-slate-950 flex items-center justify-center shrink-0 shadow-[0_4px_0_#92400e] group-hover:-translate-y-0.5 transition-transform">
            <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block font-display text-sm sm:text-lg font-bold tracking-tight text-white leading-tight truncate group-hover:text-amber-300 transition-colors">
              Hatadihi High School
            </span>
            <span className="block font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider text-cyan-300 uppercase leading-tight truncate">
              2010 Batch · Friends Forever
            </span>
          </div>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-2 text-xs font-bold"
        >
          <a
            href="#gallery"
            className="btn-3d btn-3d-mustard inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl whitespace-nowrap shrink-0 text-sm"
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>Gallery ({photosCount})</span>
          </a>

          <a
            href="#friends-db"
            className="btn-3d btn-3d-cobalt inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl whitespace-nowrap shrink-0 text-sm"
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>Friends DB ({friendsCount})</span>
          </a>

          <a
            href="#stage-3d"
            className="btn-3d btn-3d-white inline-flex items-center px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0"
          >
            <span>3D Stage</span>
          </a>

          <a
            href="#messages"
            className="btn-3d btn-3d-white inline-flex items-center px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0"
          >
            <span>Board</span>
          </a>

          <button
            type="button"
            onClick={onOpenAdmin}
            className={`btn-3d ${
              isAdmin ? 'btn-3d-plum' : 'btn-3d-white'
            } inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl cursor-pointer whitespace-nowrap shrink-0`}
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRegister}
            className="btn-3d btn-3d-teal min-h-[42px] inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 font-bold text-xs sm:text-sm rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Register</span>
          </button>

          <button
            type="button"
            onClick={onAddPhoto}
            className="btn-3d btn-3d-coral min-h-[42px] hidden sm:inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 font-bold text-xs sm:text-sm rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Photo</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden btn-3d btn-3d-white inline-flex items-center justify-center w-10 h-10 rounded-xl cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile menu"
          className="lg:hidden border-t border-white/15 bg-[#0b132b]/96 px-4 py-4 grid grid-cols-2 gap-2.5"
        >
          <a
            href="#gallery"
            onClick={() => setMobileOpen(false)}
            className="col-span-2 btn-3d btn-3d-mustard min-h-[46px] flex items-center justify-center gap-2 px-3 rounded-xl text-sm font-bold"
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>Open Gallery ({photosCount})</span>
          </a>
          <a
            href="#friends-db"
            onClick={() => setMobileOpen(false)}
            className="col-span-2 btn-3d btn-3d-cobalt min-h-[46px] flex items-center justify-center gap-2 px-3 rounded-xl text-sm font-bold"
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>Our Friend Database ({friendsCount})</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenRegister();
            }}
            className="btn-3d btn-3d-teal min-h-[46px] flex items-center justify-center gap-2 px-3 rounded-xl text-sm font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Register</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onAddPhoto();
            }}
            className="btn-3d btn-3d-coral min-h-[46px] flex items-center justify-center gap-2 px-3 rounded-xl text-sm font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Photo</span>
          </button>
          <a
            href="#stage-3d"
            onClick={() => setMobileOpen(false)}
            className="btn-3d btn-3d-white min-h-[44px] flex items-center justify-center px-3 rounded-xl text-sm font-bold"
          >
            <span>3D Stage</span>
          </a>
          <a
            href="#messages"
            onClick={() => setMobileOpen(false)}
            className="btn-3d btn-3d-white min-h-[44px] flex items-center justify-center px-3 rounded-xl text-sm font-bold"
          >
            <span>Message Board</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            className="col-span-2 btn-3d btn-3d-plum min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-xl text-sm font-bold cursor-pointer"
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>Admin Panel</span>
          </button>
          <a
            href="tel:7008424759"
            className="col-span-2 min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-xl bg-amber-300/15 border border-amber-300/40 text-xs font-mono font-bold text-amber-300"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Call Soumyaranjan Sahu (7008424759)</span>
          </a>
        </nav>
      )}
    </header>
  );
}
