import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Pause,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  loadGalleryViewMode,
  saveGalleryViewMode,
  type GalleryViewMode,
} from '../lib/fastCache';
import {
  PHOTO_CATEGORIES,
  type PhotoCategory,
  type PhotoRecord,
} from '../types/scrapbook';

interface PhotoGalleryProps {
  photos: PhotoRecord[];
  loading: boolean;
  likedPhotoIds: Set<string>;
  onAddPhoto: () => void;
  onOpenLightbox: (photo: PhotoRecord) => void;
  onDownload: (photo: PhotoRecord) => void;
  onToggleLike: (photo: PhotoRecord) => void;
  onDelete: (photo: PhotoRecord) => Promise<void> | void;
}

export function PhotoGallery({
  photos,
  loading,
  likedPhotoIds,
  onAddPhoto,
  onOpenLightbox,
  onDownload,
  onToggleLike,
  onDelete,
}: PhotoGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | PhotoCategory>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<GalleryViewMode>(() => loadGalleryViewMode());
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const topPhotoIdRef = useRef<string | undefined>(photos[0]?.id);
  const confirmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current !== null) {
        window.clearTimeout(confirmTimerRef.current);
      }
    };
  }, []);

  const handleDeleteClick = async (photo: PhotoRecord) => {
    if (photo.isFeatured || deletingId) return;
    if (confirmDeleteId !== photo.id) {
      setConfirmDeleteId(photo.id);
      if (confirmTimerRef.current !== null) {
        window.clearTimeout(confirmTimerRef.current);
      }
      confirmTimerRef.current = window.setTimeout(() => {
        setConfirmDeleteId((prev) => (prev === photo.id ? null : prev));
      }, 3800);
      return;
    }
    if (confirmTimerRef.current !== null) {
      window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
    setDeletingId(photo.id);
    setConfirmDeleteId(null);
    try {
      await onDelete(photo);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredPhotos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return photos.filter((photo) => {
      if (selectedCategory !== 'All' && photo.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        photo.title.toLowerCase().includes(q) ||
        photo.caption.toLowerCase().includes(q) ||
        photo.location.toLowerCase().includes(q) ||
        photo.authorName.toLowerCase().includes(q)
      );
    });
  }, [photos, selectedCategory, searchTerm]);

  // Reset to first slide when filters change or a brand-new photo is added
  useEffect(() => {
    const latestId = photos[0]?.id;
    if (latestId && latestId !== topPhotoIdRef.current) {
      topPhotoIdRef.current = latestId;
      setSlideIndex(0);
    }
  }, [photos]);

  useEffect(() => {
    setSlideIndex(0);
  }, [selectedCategory, searchTerm]);

  useEffect(() => {
    if (slideIndex >= filteredPhotos.length && filteredPhotos.length > 0) {
      setSlideIndex(0);
    }
  }, [filteredPhotos.length, slideIndex]);

  useEffect(() => {
    if (viewMode !== 'slider' || !autoPlay || filteredPhotos.length <= 1) {
      return;
    }
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % filteredPhotos.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [viewMode, autoPlay, filteredPhotos.length]);

  const handleSetViewMode = (mode: GalleryViewMode) => {
    setViewMode(mode);
    saveGalleryViewMode(mode);
  };

  const markFailed = (id: string) => {
    setFailedImages((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const goPrev = () => {
    if (filteredPhotos.length <= 1) return;
    setSlideIndex((prev) => (prev - 1 + filteredPhotos.length) % filteredPhotos.length);
  };

  const goNext = () => {
    if (filteredPhotos.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % filteredPhotos.length);
  };

  const activeSlide = filteredPhotos[slideIndex] || filteredPhotos[0];

  const viewOptions: { id: GalleryViewMode; label: string; icon: typeof SlidersHorizontal }[] = [
    { id: 'grid', label: 'Grid', icon: LayoutGrid },
    { id: 'slider', label: 'Slider', icon: SlidersHorizontal },
    { id: 'compact', label: 'List', icon: List },
  ];

  return (
    <section
      id="gallery"
      className="py-12 sm:py-16 bg-gradient-to-b from-[#2e104d]/35 via-[#0f3460]/30 to-[#16213e]/35 border-b border-white/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="zine-card rounded-2xl overflow-hidden bg-gradient-to-r from-amber-50 via-white to-rose-50 border-2 border-amber-300/90 mb-6">
          <div className="h-1.5 w-full rainbow-bar" aria-hidden="true" />
          <div className="p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <p className="font-mono text-xs font-bold text-coral uppercase tracking-wider">
              Featured Hub · Photo Vault ({photos.length} memories)
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Photo Gallery
            </h2>
            <p className="text-sm sm:text-base text-ink-muted max-w-[60ch]">
              Browse memories in Grid, Slider, or List view. Tap any frame to inspect full
              resolution, download a copy, or remove uploaded photos.
            </p>
          </div>

          <button
            type="button"
            onClick={onAddPhoto}
            className="btn-3d btn-3d-coral self-start md:self-auto min-h-[48px] inline-flex items-center gap-2 px-5 py-3 font-bold text-sm rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Add New Image</span>
          </button>
          </div>
        </div>

        {/* Album filters, View Switcher & Search */}
        <div className="flex flex-col gap-3.5 mb-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter photos by album"
              className="flex flex-wrap items-center gap-2"
            >
              {(['All', ...PHOTO_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`btn-3d ${
                      active ? 'btn-3d-cobalt' : 'btn-3d-white'
                    } min-h-[40px] px-3 sm:px-4 py-1.5 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap`}
                  >
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* View mode switcher */}
              <div
                role="group"
                aria-label="Gallery view layout"
                className="inline-flex items-center gap-1 p-1 bg-white border-2 border-ink rounded-xl shrink-0"
              >
                {viewOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = viewMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSetViewMode(opt.id)}
                      className={`flex-1 sm:flex-none min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-ink text-white'
                          : 'text-ink hover:bg-butter'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search titles, places..."
                  aria-label="Search gallery photos"
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 text-base sm:text-sm bg-white border-2 border-ink rounded-xl placeholder:text-ink-muted/70"
                />
              </div>
            </div>
          </div>
        </div>

        {loading && photos.length === 0 ? (
          <div className="zine-card rounded-2xl bg-white p-6 h-80 animate-pulse" />
        ) : filteredPhotos.length === 0 ? (
          <div className="zine-card rounded-xl bg-white p-10 text-center space-y-4">
            <p className="font-display text-xl font-bold text-ink">
              No matching photos yet
            </p>
            <p className="text-sm text-ink-muted max-w-md mx-auto">
              Try clearing your filter or upload a fresh snapshot to start this album.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchTerm('');
              }}
              className="btn-3d btn-3d-mustard px-4 py-2 text-sm font-bold rounded-xl cursor-pointer"
            >
              Show All Photos
            </button>
          </div>
        ) : viewMode === 'slider' && activeSlide ? (
          /* ======================== SLIDER VIEW ======================== */
          <div className="space-y-4">
            <div className="zine-card rounded-2xl bg-gradient-to-br from-amber-50 via-white to-cyan-50 overflow-hidden">
              <div
                className="relative w-full aspect-[4/3] sm:aspect-[16/9] max-h-[540px] bg-gradient-to-br from-[#161036] via-[#1c1f4a] to-[#0c2d48] select-none overflow-hidden"
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  if (touchStartX.current === null) return;
                  const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                  const delta = endX - touchStartX.current;
                  touchStartX.current = null;
                  if (Math.abs(delta) > 45) {
                    if (delta < 0) goNext();
                    else goPrev();
                  }
                }}
              >
                {failedImages.has(activeSlide.id) ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-mint via-butter to-peach p-6 text-center">
                    <ImageIcon className="w-10 h-10 text-ink" aria-hidden="true" />
                    <span className="font-display font-bold text-ink text-lg">
                      {activeSlide.title}
                    </span>
                  </div>
                ) : (
                  <img
                    src={activeSlide.imageSource}
                    alt={activeSlide.title}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    onClick={() => onOpenLightbox(activeSlide)}
                    onError={() => markFailed(activeSlide.id)}
                    className="w-full h-full object-contain cursor-pointer"
                  />
                )}

                {/* Top counter badge & autoplay */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="px-3 py-1 rounded-lg bg-slate-950/85 border border-white/25 text-white font-mono text-xs font-bold tabular-nums">
                    {slideIndex + 1} / {filteredPhotos.length}
                  </span>
                  {filteredPhotos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-950/85 border border-white/25 text-amber-300 text-xs font-bold cursor-pointer hover:bg-slate-900"
                    >
                      {autoPlay ? (
                        <>
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Auto Play</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Left / Right navigation arrows */}
                {filteredPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous photo"
                      className="btn-3d btn-3d-white absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next photo"
                      className="btn-3d btn-3d-white absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                  </>
                )}

                <span className="date-stamp absolute bottom-2.5 right-3 text-xs sm:text-sm font-semibold pointer-events-none">
                  {activeSlide.dateTaken}
                </span>
              </div>

              {/* Active slide details + actions */}
              <div className="p-4 sm:p-6 border-t-2 border-ink flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted font-mono">
                    <span className="font-bold text-cobalt">{activeSlide.category}</span>
                    {activeSlide.location && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{activeSlide.location}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>By {activeSlide.authorName}</span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-snug break-words">
                    {activeSlide.title}
                  </h3>
                  {activeSlide.caption && (
                    <p className="text-sm text-ink-muted leading-relaxed max-w-[65ch]">
                      {activeSlide.caption}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleLike(activeSlide)}
                    disabled={activeSlide.isFeatured}
                    title={
                      activeSlide.isFeatured
                        ? 'Starter archive photo'
                        : likedPhotoIds.has(activeSlide.id)
                          ? 'Remove heart'
                          : 'Heart this memory'
                    }
                    className={`min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-ink text-xs font-bold tabular-nums ${
                      activeSlide.isFeatured
                        ? 'bg-paper-alt text-ink-muted cursor-default'
                        : likedPhotoIds.has(activeSlide.id)
                          ? 'bg-peach text-coral cursor-pointer'
                          : 'bg-white text-ink hover:bg-peach cursor-pointer'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${likedPhotoIds.has(activeSlide.id) ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{activeSlide.likesCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenLightbox(activeSlide)}
                    className="btn-3d btn-3d-white min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>Full View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownload(activeSlide)}
                    className="btn-3d btn-3d-mustard min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download</span>
                  </button>

                  {!activeSlide.isFeatured && (
                    <button
                      type="button"
                      disabled={deletingId === activeSlide.id}
                      onClick={() => void handleDeleteClick(activeSlide)}
                      aria-label={`Delete ${activeSlide.title}`}
                      className={`btn-3d min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                        confirmDeleteId === activeSlide.id
                          ? 'bg-red-600 text-white border-red-900 shadow-[0_3px_0_#7f1d1d]'
                          : 'btn-3d-coral'
                      } disabled:opacity-60`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {deletingId === activeSlide.id
                          ? 'Deleting...'
                          : confirmDeleteId === activeSlide.id
                            ? 'Confirm'
                            : 'Delete'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Horizontal scrollable thumbnail strip */}
            {filteredPhotos.length > 1 && (
              <div
                aria-label="Photo slider thumbnails"
                className="flex items-center gap-2.5 overflow-x-auto pb-2"
              >
                {filteredPhotos.map((photo, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`View slide ${idx + 1}: ${photo.title}`}
                      className={`relative shrink-0 w-24 h-16 sm:w-28 sm:h-[72px] rounded-xl overflow-hidden border-2 cursor-pointer transition-opacity ${
                        active
                          ? 'border-amber-300 ring-2 ring-amber-300/70 opacity-100'
                          : 'border-white/30 opacity-70 hover:opacity-100'
                      }`}
                    >
                      {failedImages.has(photo.id) ? (
                        <div className="w-full h-full bg-butter flex items-center justify-center">
                          <ImageIcon className="w-5 h-5 text-ink" aria-hidden="true" />
                        </div>
                      ) : (
                        <img
                          src={photo.imageSource}
                          alt={photo.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => markFailed(photo.id)}
                          className="w-full h-full object-cover object-center"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : viewMode === 'compact' ? (
          /* ======================== COMPACT LIST VIEW ======================== */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPhotos.map((photo, idx) => {
              const isLiked = likedPhotoIds.has(photo.id);
              const cardTints = ['bg-butter', 'bg-mint', 'bg-peach', 'bg-skywash', 'bg-lilac'];
              const cardBg = cardTints[idx % cardTints.length];
              return (
                <article
                  key={photo.id}
                  className={`zine-card-sm rounded-xl p-3 flex items-center gap-3.5 ${cardBg}`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(photo)}
                    className="relative shrink-0 w-24 h-20 sm:w-28 sm:h-24 rounded-lg overflow-hidden border-2 border-ink bg-paper-alt cursor-pointer"
                  >
                    {failedImages.has(photo.id) ? (
                      <div className="w-full h-full bg-butter flex items-center justify-center">
                        <ImageIcon className="w-6 h-6 text-ink" aria-hidden="true" />
                      </div>
                    ) : (
                      <img
                        src={photo.imageSource}
                        alt={photo.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => markFailed(photo.id)}
                        className="w-full h-full object-cover object-center"
                      />
                    )}
                  </button>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div>
                      <p className="font-mono text-[11px] text-ink-muted truncate">
                        {photo.category} · {photo.dateTaken}
                      </p>
                      <h3 className="font-display text-base font-bold text-ink truncate">
                        {photo.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleLike(photo)}
                        disabled={photo.isFeatured}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border border-ink/25 text-xs font-semibold tabular-nums ${
                          photo.isFeatured
                            ? 'bg-paper-alt text-ink-muted cursor-default'
                            : isLiked
                              ? 'bg-peach text-coral cursor-pointer'
                              : 'bg-white text-ink hover:bg-peach cursor-pointer'
                        }`}
                      >
                        <Heart
                          className={`w-3 h-3 ${isLiked ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{photo.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenLightbox(photo)}
                        className="btn-3d btn-3d-white inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        <span>View</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownload(photo)}
                        className="btn-3d btn-3d-mustard inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>Save</span>
                      </button>

                      {!photo.isFeatured && (
                        <button
                          type="button"
                          disabled={deletingId === photo.id}
                          onClick={() => void handleDeleteClick(photo)}
                          aria-label={`Delete ${photo.title}`}
                          className={`btn-3d inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                            confirmDeleteId === photo.id
                              ? 'bg-red-600 text-white border-red-900 shadow-[0_3px_0_#7f1d1d]'
                              : 'btn-3d-coral'
                          } disabled:opacity-60`}
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {deletingId === photo.id
                              ? '...'
                              : confirmDeleteId === photo.id
                                ? 'Confirm'
                                : 'Delete'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* ======================== GRID VIEW (2-COLUMN DOUBLE-SIDE ON MOBILE) ======================== */
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
            {filteredPhotos.map((photo, index) => {
              const isLiked = likedPhotoIds.has(photo.id);
              const isConfirming = confirmDeleteId === photo.id;
              const isDeleting = deletingId === photo.id;
              const hasBroken = failedImages.has(photo.id);
              const gridTints = [
                'bg-gradient-to-br from-amber-50 via-white to-rose-50',
                'bg-gradient-to-br from-cyan-50 via-white to-blue-50',
                'bg-gradient-to-br from-violet-50 via-white to-pink-50',
                'bg-gradient-to-br from-emerald-50 via-white to-cyan-50',
              ];
              const gridBg = gridTints[index % gridTints.length];

              return (
                <article
                  key={photo.id}
                  className={`zine-card relative rounded-xl p-2 sm:p-3.5 pb-2.5 sm:pb-4 flex flex-col min-w-0 ${gridBg}`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(photo)}
                    className="relative w-full aspect-[4/3] overflow-hidden rounded-lg border-2 border-ink bg-paper-alt cursor-pointer"
                  >
                    {hasBroken ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-mint via-butter to-peach p-3 text-center">
                        <ImageIcon className="w-6 h-6 sm:w-8 sm:h-8 text-ink" aria-hidden="true" />
                        <span className="font-display font-bold text-ink text-[11px] sm:text-sm line-clamp-2">
                          {photo.title}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={photo.imageSource}
                        alt={photo.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => markFailed(photo.id)}
                        className="w-full h-full object-cover object-center"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-12 sm:h-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                    <span className="date-stamp absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2.5 text-[10px] sm:text-xs font-semibold">
                      {photo.dateTaken}
                    </span>
                  </button>

                  <div className="pt-2 sm:pt-3.5 flex-1 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-x-1.5 text-[10px] sm:text-xs text-ink-muted font-mono mb-0.5 sm:mb-1 truncate">
                        <span className="truncate">{photo.category}</span>
                        {photo.location && (
                          <>
                            <span aria-hidden="true" className="hidden sm:inline">·</span>
                            <span className="hidden sm:inline truncate">{photo.location}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-xs sm:text-lg font-bold text-ink leading-snug line-clamp-2 break-words">
                        {photo.title}
                      </h3>
                      {photo.caption && (
                        <p className="hidden sm:block text-sm text-ink-muted mt-1 line-clamp-2 leading-relaxed">
                          {photo.caption}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 sm:pt-3 border-t border-ink/15 space-y-1.5 sm:space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleLike(photo)}
                          disabled={photo.isFeatured}
                          title={
                            photo.isFeatured
                              ? 'Starter archive photo'
                              : isLiked
                                ? 'Remove heart'
                                : 'Heart this memory'
                          }
                          className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md border border-ink/25 text-[11px] sm:text-xs font-semibold tabular-nums transition-colors ${
                            photo.isFeatured
                              ? 'bg-paper-alt text-ink-muted cursor-default'
                              : isLiked
                                ? 'bg-peach text-coral border-coral cursor-pointer'
                                : 'bg-white text-ink hover:bg-peach cursor-pointer'
                          }`}
                        >
                          <Heart
                            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isLiked ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                          <span>{photo.likesCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenLightbox(photo)}
                          className="btn-3d btn-3d-white inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                      </div>

                      <div
                        className={`grid gap-1.5 ${
                          photo.isFeatured ? 'grid-cols-1' : 'grid-cols-2'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onDownload(photo)}
                          aria-label={`Download ${photo.title}`}
                          className="btn-3d btn-3d-mustard min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">Save</span>
                        </button>

                        {!photo.isFeatured && (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteClick(photo)}
                            aria-label={`Delete ${photo.title}`}
                            className={`btn-3d min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap ${
                              isConfirming
                                ? 'bg-red-600 text-white border-red-900 shadow-[0_3px_0_#7f1d1d]'
                                : 'btn-3d-coral'
                            } disabled:opacity-60`}
                          >
                            <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {isDeleting ? '...' : isConfirming ? 'Confirm' : 'Delete'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
