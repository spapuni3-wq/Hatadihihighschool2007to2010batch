import { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Trash2,
  X,
} from 'lucide-react';
import type { PhotoRecord } from '../types/scrapbook';

interface PhotoLightboxProps {
  photo: PhotoRecord | null;
  hasPrev: boolean;
  hasNext: boolean;
  isLiked: boolean;
  canDelete: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDownload: (photo: PhotoRecord) => void;
  onToggleLike: (photo: PhotoRecord) => void;
  onDelete: (photo: PhotoRecord) => void;
}

export function PhotoLightbox({
  photo,
  hasPrev,
  hasNext,
  isLiked,
  canDelete,
  onClose,
  onPrev,
  onNext,
  onDownload,
  onToggleLike,
  onDelete,
}: PhotoLightboxProps) {
  useEffect(() => {
    if (!photo) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [photo, hasPrev, hasNext, onClose, onPrev, onNext]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      className="fixed inset-0 z-50 bg-ink/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="zine-card relative w-full max-w-5xl max-h-[92vh] bg-paper rounded-xl overflow-hidden flex flex-col lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo viewer"
          className="absolute top-3 right-3 z-20 inline-flex items-center justify-center w-9 h-9 rounded-lg border-2 border-ink bg-white text-ink hover:bg-peach cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Image pane */}
        <div className="relative flex-1 bg-ink flex items-center justify-center min-h-[260px] max-h-[60vh] lg:max-h-[92vh]">
          <img
            src={photo.imageSource}
            alt={photo.title}
            referrerPolicy="no-referrer"
            className="w-full h-full max-h-[60vh] lg:max-h-[92vh] object-contain"
          />

          <span className="date-stamp absolute bottom-3 right-4 text-xs sm:text-sm font-semibold">
            {photo.dateTaken}
          </span>

          {hasPrev && (
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg border-2 border-ink bg-white/95 text-ink flex items-center justify-center hover:bg-butter cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {hasNext && (
            <button
              type="button"
              onClick={onNext}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg border-2 border-ink bg-white/95 text-ink flex items-center justify-center hover:bg-butter cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Metadata & actions sidebar */}
        <div className="w-full lg:w-80 shrink-0 p-6 bg-white border-t-2 lg:border-t-0 lg:border-l-2 border-ink flex flex-col justify-between gap-6 overflow-y-auto">
          <div className="space-y-3 pr-8 lg:pr-6">
            <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-ink-muted">
              <span>{photo.category}</span>
              <span aria-hidden="true">·</span>
              <span>{photo.dateTaken}</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-ink leading-tight">
              {photo.title}
            </h2>

            {photo.caption && (
              <p className="text-sm text-ink-muted leading-relaxed">
                {photo.caption}
              </p>
            )}

            <div className="pt-3 border-t border-ink/15 space-y-1.5 text-xs text-ink-muted">
              {photo.location && (
                <p>
                  <span className="font-semibold text-ink">Place:</span> {photo.location}
                </p>
              )}
              <p>
                <span className="font-semibold text-ink">Added by:</span> {photo.authorName}
              </p>
              <p>
                <span className="font-semibold text-ink">File:</span>{' '}
                <span className="font-mono break-all">{photo.fileName}</span>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onDownload(photo)}
              className="zine-btn w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-mustard text-ink font-bold text-sm rounded-lg cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Image</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleLike(photo)}
                disabled={photo.isFeatured}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-ink text-xs font-semibold tabular-nums ${
                  photo.isFeatured
                    ? 'bg-paper-alt text-ink-muted cursor-default'
                    : isLiked
                      ? 'bg-peach text-coral cursor-pointer'
                      : 'bg-white text-ink hover:bg-peach cursor-pointer'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {photo.likesCount} {photo.likesCount === 1 ? 'Like' : 'Likes'}
                </span>
              </button>

              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(photo)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-ink bg-white text-coral text-xs font-semibold hover:bg-peach cursor-pointer"
                  aria-label="Delete photo"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
