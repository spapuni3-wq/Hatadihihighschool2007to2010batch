import { GraduationCap, Phone } from 'lucide-react';

interface FooterProps {
  onOpenAdmin: () => void;
}

export function Footer({ onOpenAdmin }: FooterProps) {
  return (
    <footer className="border-t border-white/20 bg-gradient-to-r from-[#1b1042] via-[#112456] to-[#34114c] text-slate-100">
      <div className="h-1 w-full rainbow-bar" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 border-2 border-slate-950 flex items-center justify-center shrink-0 shadow-[0_3px_0_#92400e]">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="font-display text-lg font-bold text-white leading-tight">
              Hatadihi High School · 2010 Batch
            </p>
            <p className="text-xs text-slate-300/85">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-left text-slate-200 hover:text-amber-300 underline decoration-amber-300/40 underline-offset-4 transition-colors cursor-pointer"
              >
                Developed by Soumyaranjan Sahu (7008424759)
              </button>
              <span> · Friends Forever Alumni Portal</span>
            </p>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-200"
        >
          <a href="#gallery" className="hover:text-amber-300 transition-colors whitespace-nowrap">
            Gallery
          </a>
          <a href="#friends-db" className="hover:text-cyan-300 transition-colors whitespace-nowrap">
            Our Friend Database
          </a>
          <a href="#messages" className="hover:text-amber-300 transition-colors whitespace-nowrap">
            Message Board
          </a>
          <a href="#stage-3d" className="hover:text-cyan-300 transition-colors whitespace-nowrap">
            3D Stage
          </a>
          <a
            href="tel:7008424759"
            className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>7008424759</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
