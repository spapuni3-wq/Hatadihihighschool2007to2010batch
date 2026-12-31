import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AnimatedBackground3D } from './components/AnimatedBackground3D';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PhotoGallery } from './components/PhotoGallery';
import { PhotoLightbox } from './components/PhotoLightbox';
import { MessageBoard } from './components/MessageBoard';
import { HighlightsSection } from './components/HighlightsSection';
import { MemoryShowcase3D } from './components/MemoryShowcase3D';
import { AdminPanel } from './components/AdminPanel';
import { FriendsDatabaseSection } from './components/FriendsDatabaseSection';
import { MobileNavBar } from './components/MobileNavBar';
import { RegisterModal } from './components/RegisterModal';
import { AddPhotoModal } from './components/AddPhotoModal';
import { DeletePhotoModal } from './components/DeletePhotoModal';
import { Footer } from './components/Footer';
import { FEATURED_MESSAGES, FEATURED_PHOTOS } from './data/starterContent';
import {
  createMessagePost,
  createPhotoRecord,
  deleteMemberAndContact,
  deleteMessagePost,
  deletePhotoRecord,
  fetchMemberContactsForAdmin,
  fetchPublicMembers,
  fetchPublicMessages,
  fetchPublicPhotos,
  fetchUserLikedPhotoIds,
  subscribeToPublicMembers,
  subscribeToPublicMessages,
  subscribeToPublicPhotos,
  togglePhotoLikeAtomic,
  updateMemberProfile,
  updateMessagePost,
  updatePhotoMetadata,
  type CreatePhotoInput,
} from './lib/scrapbookApi';
import {
  loadCachedMembers,
  loadCachedMessages,
  loadCachedPhotos,
  saveCachedMembers,
  saveCachedMessages,
  saveCachedPhotos,
} from './lib/fastCache';
import { downloadImageAsset, isQuotaError } from './lib/imageUtils';
import type {
  MaritalStatus,
  MemberContactRecord,
  MemberProfileRecord,
  MessageMood,
  MessageRecord,
  NoteColor,
  PhotoCategory,
  PhotoRecord,
} from './types/scrapbook';

interface ToastNotice {
  id: number;
  tone: 'success' | 'info' | 'error';
  text: string;
}

function ScrapbookContent() {
  const { user, isAdmin, signInWithGoogle } = useAuth();

  const [cloudPhotos, setCloudPhotos] = useState<PhotoRecord[]>(() => loadCachedPhotos());
  const [cloudMessages, setCloudMessages] = useState<MessageRecord[]>(() => loadCachedMessages());
  const [members, setMembers] = useState<MemberProfileRecord[]>(() => loadCachedMembers());
  const [memberContacts, setMemberContacts] = useState<MemberContactRecord[]>([]);
  const [likedPhotoIds, setLikedPhotoIds] = useState<Set<string>>(new Set());

  const [loadingData, setLoadingData] = useState(
    () => loadCachedPhotos().length === 0
  );
  const [uploadOpen, setUploadOpen] = useState(false);
  const [isAdminPage, setIsAdminPage] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );
  const [registerOpen, setRegisterOpen] = useState(false);
  const [activeLightboxId, setActiveLightboxId] = useState<string | null>(null);
  const [pendingDeletePhoto, setPendingDeletePhoto] = useState<PhotoRecord | null>(null);
  const [deletingPhotoBusy, setDeletingPhotoBusy] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  useEffect(() => {
    const syncHash = () => {
      setIsAdminPage(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const openAdminPage = useCallback(() => {
    if (window.location.hash !== '#admin') {
      window.location.hash = '#admin';
    }
    setIsAdminPage(true);
    window.scrollTo(0, 0);
  }, []);

  const closeAdminPage = useCallback(() => {
    if (window.location.hash === '#admin') {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    setIsAdminPage(false);
    window.scrollTo(0, 0);
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastNotice['tone'] = 'success') => {
      const id = Date.now();
      setToast({ id, tone, text });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3800);
    },
    []
  );

  const refreshAllData = useCallback(async () => {
    try {
      const [photos, messages, memberList] = await Promise.all([
        fetchPublicPhotos(),
        fetchPublicMessages(),
        fetchPublicMembers(),
      ]);
      setCloudPhotos(photos);
      saveCachedPhotos(photos);
      setCloudMessages(messages);
      saveCachedMessages(messages);
      setMembers(memberList);
      saveCachedMembers(memberList);
      if (isAdmin) {
        try {
          const contacts = await fetchMemberContactsForAdmin();
          setMemberContacts(contacts);
        } catch {
          setMemberContacts([]);
        }
      }
    } catch (err) {
      if (isQuotaError(err)) {
        showToast(
          'Daily database quota reached. Showing saved featured memories until reset.',
          'error'
        );
      }
    } finally {
      setLoadingData(false);
    }
  }, [showToast, isAdmin]);

  // Real-time Firestore subscriptions for instant updates across refreshes and devices
  useEffect(() => {
    let quotaNotified = false;
    const handleSubError = (err: unknown) => {
      if (!quotaNotified && isQuotaError(err)) {
        quotaNotified = true;
        showToast(
          'Daily database quota reached. Showing saved memories until reset.',
          'error'
        );
      }
      setLoadingData(false);
    };

    const unsubPhotos = subscribeToPublicPhotos((photos) => {
      setCloudPhotos(photos);
      saveCachedPhotos(photos);
      setLoadingData(false);
    }, handleSubError);

    const unsubMessages = subscribeToPublicMessages((messages) => {
      setCloudMessages(messages);
      saveCachedMessages(messages);
    }, handleSubError);

    const unsubMembers = subscribeToPublicMembers((memberList) => {
      setMembers(memberList);
      saveCachedMembers(memberList);
    }, handleSubError);

    return () => {
      unsubPhotos();
      unsubMessages();
      unsubMembers();
    };
  }, [showToast]);

  // Fetch private mobile numbers strictly when admin opens Admin Panel
  useEffect(() => {
    if (!isAdmin) {
      setMemberContacts([]);
      return;
    }
    let active = true;
    void fetchMemberContactsForAdmin()
      .then((contacts) => {
        if (active) setMemberContacts(contacts);
      })
      .catch(() => {
        if (active) setMemberContacts([]);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, isAdminPage]);

  useEffect(() => {
    if (!user || cloudPhotos.length === 0) {
      setLikedPhotoIds(new Set());
      return;
    }
    let active = true;
    void fetchUserLikedPhotoIds(
      cloudPhotos.map((p) => p.id),
      user.uid
    ).then((set) => {
      if (active) setLikedPhotoIds(set);
    });
    return () => {
      active = false;
    };
  }, [user, cloudPhotos]);

  const allPhotos = useMemo(
    () => [...cloudPhotos, ...FEATURED_PHOTOS],
    [cloudPhotos]
  );

  const allMessages = useMemo(
    () => [...cloudMessages, ...FEATURED_MESSAGES],
    [cloudMessages]
  );

  const activeLightboxIndex = useMemo(() => {
    if (!activeLightboxId) return -1;
    return allPhotos.findIndex((p) => p.id === activeLightboxId);
  }, [allPhotos, activeLightboxId]);

  const activeLightboxPhoto =
    activeLightboxIndex >= 0 ? allPhotos[activeLightboxIndex] : null;

  const handleSavePhoto = async (input: CreatePhotoInput) => {
    const saved = await createPhotoRecord(user, input);
    setCloudPhotos((prev) => {
      const next = [saved, ...prev.filter((p) => p.id !== saved.id)];
      saveCachedPhotos(next);
      return next;
    });
    showToast(`Saved “${saved.title}” to the gallery database.`);
  };

  const handleDeletePhoto = async (photo: PhotoRecord) => {
    if (photo.isFeatured) return;
    try {
      await deletePhotoRecord(photo.id);
      setCloudPhotos((prev) => {
        const next = prev.filter((p) => p.id !== photo.id);
        saveCachedPhotos(next);
        return next;
      });
      setActiveLightboxId((prev) => (prev === photo.id ? null : prev));
      showToast(`Removed “${photo.title}” from the gallery.`, 'info');
    } catch (err) {
      if (isQuotaError(err)) {
        showToast(
          'Daily database quota reached. Please try deleting again after reset.',
          'error'
        );
      } else {
        showToast('Could not delete this photo right now. Please try again.', 'error');
      }
      throw err;
    }
  };

  const requestDeletePhoto = useCallback((photo: PhotoRecord) => {
    if (photo.isFeatured) return;
    setPendingDeletePhoto(photo);
  }, []);

  const handleConfirmDeleteAndUpdate = async (photo: PhotoRecord) => {
    if (photo.isFeatured || deletingPhotoBusy) return;
    setDeletingPhotoBusy(true);
    try {
      await handleDeletePhoto(photo);
      setPendingDeletePhoto(null);
      setUploadOpen(true);
    } catch {
      // Error toast already shown inside handleDeletePhoto; keep popup closed only on success
    } finally {
      setDeletingPhotoBusy(false);
    }
  };

  const handleToggleLike = async (photo: PhotoRecord) => {
    if (photo.isFeatured) return;
    if (!user) {
      showToast('Sign in with Google to heart memories.', 'info');
      await signInWithGoogle();
      return;
    }
    const wasLiked = likedPhotoIds.has(photo.id);
    setLikedPhotoIds((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(photo.id);
      else next.add(photo.id);
      return next;
    });
    setCloudPhotos((prev) =>
      prev.map((p) =>
        p.id === photo.id
          ? { ...p, likesCount: Math.max(0, p.likesCount + (wasLiked ? -1 : 1)) }
          : p
      )
    );
    try {
      await togglePhotoLikeAtomic(photo.id, user, wasLiked);
    } catch {
      setLikedPhotoIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(photo.id);
        else next.delete(photo.id);
        return next;
      });
      setCloudPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id
            ? { ...p, likesCount: Math.max(0, p.likesCount + (wasLiked ? 1 : -1)) }
            : p
        )
      );
      showToast('Could not update reaction right now.', 'error');
    }
  };

  const handleDownloadPhoto = async (photo: PhotoRecord) => {
    const result = await downloadImageAsset(photo.imageSource, photo.fileName);
    if (result === 'downloaded') {
      showToast(`Downloading ${photo.fileName}`);
    } else {
      showToast(`Opened download link for ${photo.fileName}`, 'info');
    }
  };

  const handlePostMessage = async (input: {
    title: string;
    body: string;
    mood: MessageMood;
    color: NoteColor;
  }) => {
    if (!user) return;
    const saved = await createMessagePost(user, input);
    setCloudMessages((prev) => {
      const next = [saved, ...prev.filter((m) => m.id !== saved.id)];
      saveCachedMessages(next);
      return next;
    });
    showToast('Pinned your note to the message board.');
  };

  const handleDeleteMessage = async (message: MessageRecord) => {
    if (!user || message.isFeatured) return;
    await deleteMessagePost(message.id);
    setCloudMessages((prev) => {
      const next = prev.filter((m) => m.id !== message.id);
      saveCachedMessages(next);
      return next;
    });
    showToast('Removed your note from the board.', 'info');
  };

  const handleUpdatePhoto = async (
    photoId: string,
    updates: {
      title: string;
      caption: string;
      category: PhotoCategory;
      dateTaken: string;
      location: string;
    }
  ) => {
    await updatePhotoMetadata(photoId, updates);
    setCloudPhotos((prev) => {
      const next = prev.map((p) => (p.id === photoId ? { ...p, ...updates } : p));
      saveCachedPhotos(next);
      return next;
    });
    showToast('Updated photo details in the database.');
  };

  const handleUpdateMessage = async (
    messageId: string,
    updates: { title: string; body: string; mood: MessageMood; color: NoteColor }
  ) => {
    await updateMessagePost(messageId, updates);
    setCloudMessages((prev) => {
      const next = prev.map((m) => (m.id === messageId ? { ...m, ...updates } : m));
      saveCachedMessages(next);
      return next;
    });
    showToast('Updated message board note.');
  };

  const handleMemberRegistered = (record: MemberProfileRecord) => {
    setMembers((prev) => {
      if (prev.some((m) => m.memberId === record.memberId)) {
        return prev;
      }
      const next = [record, ...prev];
      saveCachedMembers(next);
      return next;
    });
    showToast(`Added ${record.displayName} to Our Friend Database.`);
  };

  const handleUpdateMember = async (
    memberId: string,
    updates: {
      displayName: string;
      bio: string;
      avatarColor: NoteColor;
      maritalStatus: MaritalStatus;
      childrenCount: number;
      remarks: string;
    }
  ) => {
    await updateMemberProfile(memberId, updates);
    setMembers((prev) => {
      const next = prev.map((m) => (m.memberId === memberId ? { ...m, ...updates } : m));
      saveCachedMembers(next);
      return next;
    });
    showToast('Updated friend details in the database.');
  };

  const handleDeleteMember = async (member: MemberProfileRecord) => {
    if (!isAdmin) return;
    await deleteMemberAndContact(member.memberId);
    setMembers((prev) => {
      const next = prev.filter((m) => m.memberId !== member.memberId);
      saveCachedMembers(next);
      return next;
    });
    setMemberContacts((prev) => prev.filter((c) => c.memberId !== member.memberId));
    showToast(`Removed ${member.displayName} from Our Friend Database.`, 'info');
  };

  return (
    <div
      className={`relative min-h-screen flex flex-col ${
        isAdminPage ? '' : 'pb-16 md:pb-0'
      }`}
    >
      <AnimatedBackground3D />

      {isAdminPage ? (
        <main className="flex-1">
          <AdminPanel
            onBack={closeAdminPage}
            cloudPhotos={cloudPhotos}
            cloudMessages={cloudMessages}
            members={members}
            memberContacts={memberContacts}
            onRefresh={refreshAllData}
            onAddPhoto={() => setUploadOpen(true)}
            onMemberAdded={handleMemberRegistered}
            onInspectPhoto={(photo) => setActiveLightboxId(photo.id)}
            onDownloadPhoto={(photo) => void handleDownloadPhoto(photo)}
            onUpdatePhoto={handleUpdatePhoto}
            onDeletePhoto={async (photo) => {
              requestDeletePhoto(photo);
            }}
            onUpdateMessage={handleUpdateMessage}
            onDeleteMessage={handleDeleteMessage}
            onUpdateMember={handleUpdateMember}
            onDeleteMember={handleDeleteMember}
          />
        </main>
      ) : (
        <>
          <Navbar
            onAddPhoto={() => setUploadOpen(true)}
            onOpenRegister={() => setRegisterOpen(true)}
            photosCount={allPhotos.length}
            friendsCount={members.length}
          />

          <main className="flex-1">
            <HeroSection
              featuredPhotos={FEATURED_PHOTOS}
              stats={{
                photosCount: allPhotos.length,
                friendsCount: members.length,
                messagesCount: allMessages.length,
              }}
              onOpenRegister={() => setRegisterOpen(true)}
              onInspectPhoto={(photo) => setActiveLightboxId(photo.id)}
            />

            <PhotoGallery
              photos={allPhotos}
              loading={loadingData}
              likedPhotoIds={likedPhotoIds}
              onAddPhoto={() => setUploadOpen(true)}
              onOpenLightbox={(photo) => setActiveLightboxId(photo.id)}
              onDownload={(photo) => void handleDownloadPhoto(photo)}
              onToggleLike={(photo) => void handleToggleLike(photo)}
              onDelete={(photo) => requestDeletePhoto(photo)}
            />

            <FriendsDatabaseSection
              members={members}
              loading={loadingData}
              onOpenRegister={() => setRegisterOpen(true)}
            />

            <MessageBoard
              messages={allMessages}
              loading={loadingData}
              onPostMessage={handlePostMessage}
              onDeleteMessage={handleDeleteMessage}
            />

            <HighlightsSection
              featuredPhotos={FEATURED_PHOTOS}
              onDownload={(photo) => void handleDownloadPhoto(photo)}
              onInspect={(photo) => setActiveLightboxId(photo.id)}
            />

            <MemoryShowcase3D
              photos={allPhotos}
              onSelectPhoto={(photo) => setActiveLightboxId(photo.id)}
            />
          </main>

          <Footer onOpenAdmin={openAdminPage} />

          <MobileNavBar onOpenRegister={() => setRegisterOpen(true)} />
        </>
      )}

      <RegisterModal
        open={registerOpen}
        existingMembers={members}
        onClose={() => setRegisterOpen(false)}
        onRegistered={handleMemberRegistered}
      />

      <AddPhotoModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSave={handleSavePhoto}
      />

      <PhotoLightbox
        photo={activeLightboxPhoto}
        hasPrev={activeLightboxIndex > 0}
        hasNext={
          activeLightboxIndex >= 0 && activeLightboxIndex < allPhotos.length - 1
        }
        isLiked={
          activeLightboxPhoto ? likedPhotoIds.has(activeLightboxPhoto.id) : false
        }
        canDelete={Boolean(activeLightboxPhoto && !activeLightboxPhoto.isFeatured)}
        onClose={() => setActiveLightboxId(null)}
        onPrev={() => {
          if (activeLightboxIndex > 0) {
            setActiveLightboxId(allPhotos[activeLightboxIndex - 1].id);
          }
        }}
        onNext={() => {
          if (activeLightboxIndex < allPhotos.length - 1) {
            setActiveLightboxId(allPhotos[activeLightboxIndex + 1].id);
          }
        }}
        onDownload={(photo) => void handleDownloadPhoto(photo)}
        onToggleLike={(photo) => void handleToggleLike(photo)}
        onDelete={(photo) => requestDeletePhoto(photo)}
      />

      <DeletePhotoModal
        photo={pendingDeletePhoto}
        deleting={deletingPhotoBusy}
        onCancel={() => {
          if (!deletingPhotoBusy) setPendingDeletePhoto(null);
        }}
        onConfirmDeleteAndUpdate={handleConfirmDeleteAndUpdate}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:right-5 z-50 sm:max-w-sm zine-card-sm rounded-xl px-4 py-3 flex items-center gap-3 text-sm font-semibold ${
            toast.tone === 'error'
              ? 'bg-peach text-ink'
              : toast.tone === 'info'
                ? 'bg-skywash text-ink'
                : 'bg-mint text-ink'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-teal shrink-0" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 text-cobalt shrink-0" aria-hidden="true" />
          )}
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-0.5 text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ScrapbookContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
