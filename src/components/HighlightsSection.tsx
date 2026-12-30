import { Download } from 'lucide-react';
import type { PhotoRecord } from '../types/scrapbook';

interface HighlightsSectionProps {
  featuredPhotos: PhotoRecord[];
  onDownload: (photo: PhotoRecord) => void;
  onInspect: (photo: PhotoRecord) => void;
}

export function HighlightsSection({
  featuredPhotos,
  onDownload,
  onInspect,
}: HighlightsSectionProps) {
  return (
    <section
      id="crew"
      className="py-16 sm:py-20 bg-gradient-to-b from-[#0d3b52]/35 via-[#1c2360]/35 to-[#3d1559]/35 border-t border-white/20"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="space-y-2 mb-8">
          <p className="font-mono text-xs font-semibold text-amber-300 uppercase tracking-wider">
            Featured Chapters · 2010 Batch
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Greatest Hits from the Roll
          </h2>
          <p className="text-sm sm:text-base text-slate-100/90 max-w-[60ch]">
            Two unforgettable moments anchoring our alumni archive. View full size anytime or save
            a copy for your phone wallpaper.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {featuredPhotos.map((photo, idx) => (
            <article
              key={photo.id}
              className={`zine-card rounded-2xl p-5 flex flex-col justify-between gap-5 ${
                idx === 0
                  ? 'bg-gradient-to-br from-amber-100 via-yellow-50 to-rose-100'
                  : 'bg-gradient-to-br from-cyan-100 via-sky-50 to-violet-100'
              }`}
            >
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => onInspect(photo)}
                  className="block w-full overflow-hidden rounded-xl border-2 border-ink bg-white aspect-[16/10] cursor-pointer"
                >
                  <img
                    src={photo.imageSource}
                    alt={photo.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center hover:scale-[1.02] transition-transform duration-200"
                  />
                </button>
                <div className="space-y-1.5">
                  <p className="font-mono text-xs text-ink-muted">
                    {photo.category} · {photo.location} · {photo.dateTaken}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-ink">
                    {photo.title}
                  </h3>
                  <p className="text-sm text-ink leading-relaxed">
                    {photo.caption}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onInspect(photo)}
                  className="btn-3d btn-3d-white px-4 py-2 font-bold text-sm rounded-xl cursor-pointer"
                >
                  <span>Open Full View</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDownload(photo)}
                  className="btn-3d btn-3d-cobalt inline-flex items-center gap-1.5 px-4 py-2 font-bold text-sm rounded-xl cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download Print</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
