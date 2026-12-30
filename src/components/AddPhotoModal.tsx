import React, { useRef, useState } from 'react';
import { Link2, Upload, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  compressImageFile,
  formatFileSize,
  isValidHttpsUrl,
  sanitizeFileName,
} from '../lib/imageUtils';
import {
  LIMITS,
  PHOTO_CATEGORIES,
  type PhotoCategory,
} from '../types/scrapbook';
import type { CreatePhotoInput } from '../lib/scrapbookApi';

interface AddPhotoModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: CreatePhotoInput) => Promise<void>;
}

function defaultTodayStamp(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${mm}.${dd}.${now.getFullYear()}`;
}

export function AddPhotoModal({ open, onClose, onSave }: AddPhotoModalProps) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [uploaderName, setUploaderName] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<PhotoCategory>('Campus Days');
  const [dateTaken, setDateTaken] = useState(defaultTodayStamp());
  const [location, setLocation] = useState('');

  const [previewUrl, setPreviewUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSizeText, setFileSizeText] = useState('');
  const [externalUrl, setExternalUrl] = useState('');

  const [processing, setProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setUploaderName('');
    setTitle('');
    setCaption('');
    setCategory('Campus Days');
    setDateTaken(defaultTodayStamp());
    setLocation('');
    setPreviewUrl('');
    setFileName('');
    setFileSizeText('');
    setExternalUrl('');
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const result = await compressImageFile(file);
      setPreviewUrl(result.dataUrl);
      setFileName(result.fileName);
      setFileSizeText(
        `${formatFileSize(result.approxBytes)} · ${result.width}×${result.height}px`
      );
      if (!title.trim()) {
        const guess = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
        setTitle(guess.slice(0, LIMITS.titleMax));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
      setPreviewUrl('');
      setFileName('');
      setFileSizeText('');
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Give your memory a title.');
      return;
    }

    let imageSource = '';
    let finalFileName = '';
    if (mode === 'upload') {
      if (!previewUrl) {
        setError('Choose a photo from your device first.');
        return;
      }
      imageSource = previewUrl;
      finalFileName = fileName || sanitizeFileName(`${cleanTitle}.jpg`);
    } else {
      const trimmedUrl = externalUrl.trim();
      if (!isValidHttpsUrl(trimmedUrl)) {
        setError('Enter a valid HTTPS image link (starting with https://).');
        return;
      }
      imageSource = trimmedUrl;
      finalFileName = sanitizeFileName(`${cleanTitle}.jpg`);
    }

    setSubmitting(true);
    try {
      await onSave({
        title: cleanTitle,
        caption: caption.trim(),
        category,
        dateTaken: dateTaken.trim() || defaultTodayStamp(),
        location: location.trim(),
        imageSource,
        imageType: mode,
        fileName: finalFileName,
        uploaderName: uploaderName.trim(),
      });
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save photo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add photo to gallery"
      className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={handleClose}
    >
      <div
        className="zine-card relative w-full max-w-xl max-h-[92vh] bg-paper rounded-xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 px-4 sm:px-6 py-3.5 sm:py-4 bg-mustard border-b-2 border-ink flex items-center justify-between gap-4">
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
            Add a Photo Memory
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close upload dialog"
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg border-2 border-ink bg-white text-ink flex items-center justify-center hover:bg-peach cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="p-4 sm:p-6 space-y-5"
          style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
        >
          {/* Mode switch */}
          <div className="flex items-center gap-2 p-1 bg-white border-2 border-ink rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('upload');
                setError(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                mode === 'upload' ? 'bg-ink text-white' : 'text-ink hover:bg-paper-alt'
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload File</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('url');
                setError(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                mode === 'url' ? 'bg-ink text-white' : 'text-ink hover:bg-paper-alt'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Image URL</span>
            </button>
          </div>

          {mode === 'upload' ? (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
                id="photo-file-input"
              />
              <label
                htmlFor="photo-file-input"
                className="block w-full rounded-xl border-2 border-dashed border-ink bg-white hover:bg-mint/40 transition-colors p-5 text-center cursor-pointer"
              >
                {previewUrl ? (
                  <div className="space-y-3">
                    <img
                      src={previewUrl}
                      alt="Selected preview"
                      className="max-h-56 mx-auto rounded-lg border-2 border-ink object-contain"
                    />
                    <p className="text-xs font-mono text-ink-muted">
                      {fileName} · {fileSizeText} · Click to swap
                    </p>
                  </div>
                ) : (
                  <div className="py-5 space-y-2">
                    <Upload className="w-7 h-7 mx-auto text-teal" aria-hidden="true" />
                    <p className="text-sm font-bold text-ink">
                      {processing ? 'Optimizing photo for storage...' : 'Click to choose a photo'}
                    </p>
                    <p className="text-xs text-ink-muted">
                      JPEG, PNG, or WebP · Auto-compressed for fast database saving
                    </p>
                  </div>
                )}
              </label>
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor="photo-url-input"
                className="block text-xs font-semibold text-ink"
              >
                HTTPS Image Link
              </label>
              <input
                id="photo-url-input"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://example.com/our-trip.jpg"
                className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border-2 border-ink rounded-lg"
              />
              {isValidHttpsUrl(externalUrl) && (
                <img
                  src={externalUrl.trim()}
                  alt="URL preview"
                  referrerPolicy="no-referrer"
                  className="max-h-48 rounded-lg border-2 border-ink object-contain bg-white"
                />
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!user && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="photo-uploader-name"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Your Name (optional)
                </label>
                <input
                  id="photo-uploader-name"
                  type="text"
                  maxLength={LIMITS.displayNameMax}
                  value={uploaderName}
                  onChange={(e) => setUploaderName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border-2 border-ink rounded-lg"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="photo-title-input"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Title
              </label>
              <input
                id="photo-title-input"
                type="text"
                maxLength={LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Sunset at the Hilltop"
                className="w-full px-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border-2 border-ink rounded-lg"
              />
            </div>

            <div>
              <label
                htmlFor="photo-category-select"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Album
              </label>
              <select
                id="photo-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as PhotoCategory)}
                className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border-2 border-ink rounded-lg cursor-pointer"
              >
                {PHOTO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="photo-date-input"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Camera Date Stamp
              </label>
              <input
                id="photo-date-input"
                type="text"
                maxLength={LIMITS.dateTakenMax}
                value={dateTaken}
                onChange={(e) => setDateTaken(e.target.value)}
                placeholder="12.28.2026"
                className="w-full px-3.5 py-2.5 sm:py-2 text-base sm:text-sm font-mono bg-white border-2 border-ink rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="photo-location-input"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Location (optional)
              </label>
              <input
                id="photo-location-input"
                type="text"
                maxLength={LIMITS.locationMax}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Campus Lawn, Hilltop View..."
                className="w-full px-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border-2 border-ink rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="photo-caption-input"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Caption / Story (optional)
              </label>
              <textarea
                id="photo-caption-input"
                rows={3}
                maxLength={LIMITS.captionMax}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a quick note about the moment..."
                className="w-full px-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border-2 border-ink rounded-lg resize-y"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-coral font-semibold bg-peach border border-coral/40 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-ink/15">
            <button
              type="button"
              onClick={handleClose}
              className="btn-3d btn-3d-white min-h-[44px] px-4 py-2.5 text-sm font-bold rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || processing}
              className="btn-3d btn-3d-coral min-h-[44px] px-5 py-2.5 text-sm font-bold rounded-xl cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save to Gallery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
