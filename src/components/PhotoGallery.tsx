import { useMemo, useState } from 'react';
import { Download, Eye, Heart, Image as ImageIcon, Plus, Search } from 'lucide-react';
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
}

export function PhotoGallery({
  photos,
  loading,
  likedPhotoIds,
  onAddPhoto,
  onOpenLightbox,
  onDownload,
  onToggleLike,
}: PhotoGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | PhotoCategory>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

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

  const markFailed = (id: string) => {
    setFailedImages((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return (
    <section
      id="gallery"
      className="py-14 sm:py-18 bg-slate-950/25 border-b border-white/15"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="zine-card rounded-2xl bg-white/96 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8 border-2 border-amber-300/80">
          <div className="space-y-2">
            <p className="font-mono text-xs font-bold text-coral uppercase tracking-wider">
              Featured Hub · Photo Vault ({photos.length} memories)
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Photo Gallery
            </h2>
            <p className="text-sm sm:text-base text-ink-muted max-w-[60ch]">
              Click any frame to open the full-resolution lightbox view, read the story behind the
              shot, or download a copy straight to your device.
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

        {/* Interactive filter bar & search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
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
                  } min-h-[40px] px-4 py-1.5 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap`}
                >
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search titles, places, friends..."
              aria-label="Search gallery photos"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border-2 border-ink rounded-lg placeholder:text-ink-muted/70"
            />
          </div>
        </div>

        {loading && photos.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="zine-card rounded-xl bg-white p-3 h-80 animate-pulse"
              />
            ))}
          </div>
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
              className="zine-btn px-4 py-2 bg-mustard text-ink text-sm font-semibold rounded-lg cursor-pointer"
            >
              Show All Photos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredPhotos.map((photo, index) => {
              const isLiked = likedPhotoIds.has(photo.id);
              const isWide = index === 0 && filteredPhotos.length >= 2 && selectedCategory === 'All' && !searchTerm;
              const hasBroken = failedImages.has(photo.id);
              const tiltClass =
                index % 3 === 0
                  ? 'md:hover:-rotate-1'
                  : index % 3 === 1
                    ? 'md:hover:rotate-1'
                    : 'md:hover:-rotate-[0.6deg]';

              return (
                <article
                  key={photo.id}
                  className={`zine-card relative rounded-xl bg-white p-3.5 pb-4 flex flex-col transition-transform duration-200 ${tiltClass} ${
                    isWide ? 'lg:col-span-2' : ''
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`tape-strip absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 ${
                      index % 2 === 0 ? '-rotate-2' : 'rotate-2'
                    } z-10`}
                  />

                  <button
                    type="button"
                    onClick={() => onOpenLightbox(photo)}
                    className={`group relative w-full overflow-hidden rounded-lg border-2 border-ink bg-paper-alt cursor-pointer ${
                      isWide ? 'aspect-[16/10]' : 'aspect-[4/3]'
                    }`}
                  >
                    {hasBroken ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-mint via-butter to-peach p-6 text-center">
                        <ImageIcon className="w-8 h-8 text-ink" aria-hidden="true" />
                        <span className="font-display font-bold text-ink text-sm">
                          {photo.title}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={photo.imageSource}
                        alt={photo.title}
                        referrerPolicy="no-referrer"
                        onError={() => markFailed(photo.id)}
                        className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                    <span className="date-stamp absolute bottom-2 right-2.5 text-xs font-semibold">
                      {photo.dateTaken}
                    </span>
                  </button>

                  <div className="pt-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted font-mono mb-1">
                        <span>{photo.category}</span>
                        {photo.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{photo.location}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold text-ink leading-snug">
                        {photo.title}
                      </h3>
                      {photo.caption && (
                        <p className="text-sm text-ink-muted mt-1 line-clamp-2 leading-relaxed">
                          {photo.caption}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-ink/15 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleLike(photo)}
                        disabled={photo.isFeatured}
                        title={
                          photo.isFeatured
                            ? 'Upload or add photos after signing in to save reactions'
                            : isLiked
                              ? 'Remove heart'
                              : 'Heart this memory'
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-ink/25 text-xs font-semibold tabular-nums transition-colors ${
                          photo.isFeatured
                            ? 'bg-paper-alt text-ink-muted cursor-default'
                            : isLiked
                              ? 'bg-peach text-coral border-coral cursor-pointer'
                              : 'bg-white text-ink hover:bg-peach cursor-pointer'
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{photo.likesCount}</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenLightbox(photo)}
                          className="btn-3d btn-3d-white inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownload(photo)}
                          className="btn-3d btn-3d-mustard inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Download</span>
                        </button>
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
