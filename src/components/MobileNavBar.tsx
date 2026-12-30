import {
  Database,
  Image as ImageIcon,
  MessageSquare,
  Shield,
  UserPlus,
} from 'lucide-react';

interface MobileNavBarProps {
  onOpenAdmin: () => void;
  onOpenRegister: () => void;
}

export function MobileNavBar({
  onOpenAdmin,
  onOpenRegister,
}: MobileNavBarProps) {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-r from-[#1a1040] via-[#132559] to-[#2e104d] border-t border-white/20 shadow-[0_-8px_24px_rgba(12,8,34,0.5)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="h-[3px] w-full rainbow-bar" aria-hidden="true" />
      <div className="grid grid-cols-5 h-16 items-center">
        <a
          href="#friends-db"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-blue-300 active:bg-white/10 h-full transition-colors"
        >
          <Database className="w-5 h-5" aria-hidden="true" />
          <span>Friends DB</span>
        </a>

        <button
          type="button"
          onClick={onOpenRegister}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-cyan-300 active:bg-white/10 h-full cursor-pointer transition-colors"
        >
          <UserPlus className="w-5 h-5" aria-hidden="true" />
          <span>Register</span>
        </button>

        {/* Raised center Gallery 3D animated golden highlight button */}
        <div className="flex items-center justify-center h-full">
          <a
            href="#gallery"
            className="btn-3d btn-3d-mustard animate-float-gentle -mt-5 w-[68px] h-[62px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold leading-none"
          >
            <ImageIcon className="w-5 h-5" aria-hidden="true" />
            <span>Gallery</span>
          </a>
        </div>

        <a
          href="#messages"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-rose-300 active:bg-white/10 h-full transition-colors"
        >
          <MessageSquare className="w-5 h-5" aria-hidden="true" />
          <span>Board</span>
        </a>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-violet-300 active:bg-white/10 h-full cursor-pointer transition-colors"
        >
          <Shield className="w-5 h-5" aria-hidden="true" />
          <span>Admin</span>
        </button>
      </div>
    </nav>
  );
}
