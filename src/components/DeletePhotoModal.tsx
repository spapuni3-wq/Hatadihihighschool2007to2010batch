import { useEffect } from 'react';
import { AlertTriangle, Trash2, Upload, X } from 'lucide-react';
import type { PhotoRecord } from '../types/scrapbook';

interface DeletePhotoModalProps {
  photo: PhotoRecord | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirmDeleteAndUpdate: (photo: PhotoRecord) => Promise<void> | void;
}

export function DeletePhotoModal({
  photo,
  deleting,
  onCancel,
  onConfirmDeleteAndUpdate,
}: DeletePhotoModalProps) {
  useEffect(() => {
    if (!photo) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (!deleting) onCancel();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [photo, deleting, onCancel]);

  if (!photo) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-photo-dialog-title"
      aria-describedby="delete-photo-dialog-desc"
      className="fixed inset-0 z-[60] bg-[#0f0a24]/80 flex items-center justify-center p-4"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="zine-card relative w-full max-w-md rounded-2xl bg-gradient-to-br from-amber-50 via-white to-rose-50 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full rainbow-bar" aria-hidden="true" />

        <button
          type="button"
          disabled={deleting}
          onClick={onCancel}
          aria-label="Close delete confirmation"
          className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded-xl border-2 border-ink bg-white text-ink hover:bg-peach cursor-pointer disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3 pr-9">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 text-white border-2 border-ink flex items-center justify-center shrink-0 shadow-[0_3px_0_#7f1d1d]">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2
                id="delete-photo-dialog-title"
                className="font-display text-xl sm:text-2xl font-bold text-ink leading-tight"
              >
                Are you sure to delete?
              </h2>
              <p
                id="delete-photo-dialog-desc"
                className="text-xs sm:text-sm text-ink-muted leading-relaxed"
              >
                Choose <strong>No</strong> to keep this photo. Choose{' '}
                <strong>Update a New Photo</strong> to delete this image and upload a new one.
              </p>
            </div>
          </div>

          {/* Photo preview card */}
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border-2 border-ink">
            <img
              src={photo.imageSource}
              alt={photo.title}
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-16 rounded-lg object-cover border border-ink/30 shrink-0 bg-paper-alt"
            />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm sm:text-base font-bold text-ink truncate">
                {photo.title}
              </p>
              <p className="font-mono text-[11px] text-ink-muted truncate">
                {photo.category} · {photo.dateTaken}
              </p>
            </div>
          </div>

          {/* Action buttons: First = No, Second = Update a New Photo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={deleting}
              onClick={onCancel}
              autoFocus
              className="btn-3d btn-3d-white min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              <span>No</span>
            </button>

            <button
              type="button"
              disabled={deleting}
              onClick={() => void onConfirmDeleteAndUpdate(photo)}
              className="btn-3d btn-3d-coral min-h-[46px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {deleting ? (
                <>
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Update a New Photo</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
