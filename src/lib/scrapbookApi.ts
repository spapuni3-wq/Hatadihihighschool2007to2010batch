import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeFileName } from './imageUtils';
import {
  LIMITS,
  type ChatMessageRecord,
  type ChatRoom,
  type MaritalStatus,
  type MemberContactRecord,
  type MemberProfileRecord,
  type MessageMood,
  type MessageRecord,
  type NoteColor,
  type PhotoCategory,
  type PhotoRecord,
  type QuizCategory,
  type QuizQuestionRecord,
  type QuizScoreRecord,
} from '../types/scrapbook';

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function getDisplayName(user: User): string {
  return (user.displayName || user.email?.split('@')[0] || 'Friend')
    .trim()
    .slice(0, LIMITS.displayNameMax);
}

function mapPhotoDoc(id: string, data: Record<string, unknown>): PhotoRecord {
  return {
    id,
    title: String(data.title || ''),
    caption: String(data.caption || ''),
    category: (data.category as PhotoCategory) || 'Throwbacks',
    dateTaken: String(data.dateTaken || ''),
    location: String(data.location || ''),
    imageSource: String(data.imageSource || ''),
    imageType: data.imageType === 'upload' ? 'upload' : 'url',
    fileName: String(data.fileName || 'memory.jpg'),
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'Friend'),
    likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
    isPublic: Boolean(data.isPublic),
    createdAtMs: toMillis(data.createdAt),
  };
}

export function subscribeToPublicPhotos(
  onUpdate: (photos: PhotoRecord[]) => void,
  onError?: (error: unknown) => void
): () => void {
  const path = 'photos';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapPhotoDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function fetchPublicPhotos(): Promise<PhotoRecord[]> {
  const path = 'photos';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPhotoDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserLikedPhotoIds(
  photoIds: string[],
  userId: string
): Promise<Set<string>> {
  const liked = new Set<string>();
  const checks = photoIds.slice(0, 30).map(async (photoId) => {
    const likeRef = doc(db, 'photos', photoId, 'likes', userId);
    try {
      const snap = await getDoc(likeRef);
      if (snap.exists()) {
        liked.add(photoId);
      }
    } catch {
      // Ignore individual lookup hiccups for UI heart state
    }
  });
  await Promise.all(checks);
  return liked;
}

export interface CreatePhotoInput {
  title: string;
  caption: string;
  category: PhotoCategory;
  dateTaken: string;
  location: string;
  imageSource: string;
  imageType: 'upload' | 'url';
  fileName: string;
  uploaderName?: string;
}

export async function createPhotoRecord(
  user: User | null,
  input: CreatePhotoInput
): Promise<PhotoRecord> {
  const path = 'photos';
  const authorId = user ? user.uid : 'guest';
  const authorName = user
    ? getDisplayName(user)
    : (input.uploaderName?.trim() || 'Batch Friend').slice(0, LIMITS.displayNameMax);
  const payload = {
    title: input.title.trim().slice(0, LIMITS.titleMax),
    caption: input.caption.trim().slice(0, LIMITS.captionMax),
    category: input.category,
    dateTaken: input.dateTaken.trim().slice(0, LIMITS.dateTakenMax),
    location: input.location.trim().slice(0, LIMITS.locationMax),
    imageSource: input.imageSource.slice(0, LIMITS.imageSourceMax),
    imageType: input.imageType,
    fileName: sanitizeFileName(input.fileName),
    authorId,
    authorName,
    likesCount: 0,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return {
      id: ref.id,
      title: payload.title,
      caption: payload.caption,
      category: payload.category,
      dateTaken: payload.dateTaken,
      location: payload.location,
      imageSource: payload.imageSource,
      imageType: payload.imageType,
      fileName: payload.fileName,
      authorId: payload.authorId,
      authorName: payload.authorName,
      likesCount: 0,
      isPublic: true,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePhotoMetadata(
  photoId: string,
  updates: Pick<CreatePhotoInput, 'title' | 'caption' | 'category' | 'dateTaken' | 'location'>
): Promise<void> {
  const path = `photos/${photoId}`;
  try {
    await updateDoc(doc(db, 'photos', photoId), {
      title: updates.title.trim().slice(0, LIMITS.titleMax),
      caption: updates.caption.trim().slice(0, LIMITS.captionMax),
      category: updates.category,
      dateTaken: updates.dateTaken.trim().slice(0, LIMITS.dateTakenMax),
      location: updates.location.trim().slice(0, LIMITS.locationMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePhotoRecord(photoId: string): Promise<void> {
  const path = `photos/${photoId}`;
  try {
    await deleteDoc(doc(db, 'photos', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function togglePhotoLikeAtomic(
  photoId: string,
  user: User,
  currentlyLiked: boolean
): Promise<void> {
  const path = `photos/${photoId}`;
  const batch = writeBatch(db);
  const photoRef = doc(db, 'photos', photoId);
  const likeRef = doc(db, 'photos', photoId, 'likes', user.uid);

  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(photoRef, {
      likesCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      userId: user.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(photoRef, {
      likesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapMessageDoc(id: string, data: Record<string, unknown>): MessageRecord {
  return {
    id,
    title: String(data.title || ''),
    body: String(data.body || ''),
    mood: (data.mood as MessageMood) || 'Nostalgic',
    color: (data.color as NoteColor) || 'butter',
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'Friend'),
    isPublic: Boolean(data.isPublic),
    createdAtMs: toMillis(data.createdAt),
  };
}

export function subscribeToPublicMessages(
  onUpdate: (messages: MessageRecord[]) => void,
  onError?: (error: unknown) => void
): () => void {
  const path = 'messages';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapMessageDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function fetchPublicMessages(): Promise<MessageRecord[]> {
  const path = 'messages';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapMessageDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createMessagePost(
  user: User,
  input: { title: string; body: string; mood: MessageMood; color: NoteColor }
): Promise<MessageRecord> {
  const path = 'messages';
  const payload = {
    title: input.title.trim().slice(0, LIMITS.titleMax),
    body: input.body.trim().slice(0, LIMITS.messageBodyMax),
    mood: input.mood,
    color: input.color,
    authorId: user.uid,
    authorName: getDisplayName(user),
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return {
      id: ref.id,
      title: payload.title,
      body: payload.body,
      mood: payload.mood,
      color: payload.color,
      authorId: payload.authorId,
      authorName: payload.authorName,
      isPublic: true,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMessagePost(
  messageId: string,
  updates: { title: string; body: string; mood: MessageMood; color: NoteColor }
): Promise<void> {
  const path = `messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'messages', messageId), {
      title: updates.title.trim().slice(0, LIMITS.titleMax),
      body: updates.body.trim().slice(0, LIMITS.messageBodyMax),
      mood: updates.mood,
      color: updates.color,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMessagePost(messageId: string): Promise<void> {
  const path = `messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicQuizQuestions(): Promise<QuizQuestionRecord[]> {
  const path = 'quizQuestions';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const opts = Array.isArray(data.options) ? data.options : ['', '', '', ''];
        return {
          id: d.id,
          question: String(data.question || ''),
          options: [
            String(opts[0] || ''),
            String(opts[1] || ''),
            String(opts[2] || ''),
            String(opts[3] || ''),
          ] as [string, string, string, string],
          correctIndex: typeof data.correctIndex === 'number' ? data.correctIndex : 0,
          explanation: String(data.explanation || ''),
          category: (data.category as QuizCategory) || 'Inside Jokes',
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Friend'),
          isPublic: Boolean(data.isPublic),
          createdAtMs: toMillis(data.createdAt),
        } satisfies QuizQuestionRecord;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createQuizQuestion(
  user: User,
  input: {
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
    category: QuizCategory;
  }
): Promise<QuizQuestionRecord> {
  const path = 'quizQuestions';
  const payload = {
    question: input.question.trim().slice(0, LIMITS.questionMax),
    options: input.options.map((o) => o.trim().slice(0, LIMITS.optionMax)) as [
      string,
      string,
      string,
      string,
    ],
    correctIndex: input.correctIndex,
    explanation: input.explanation.trim().slice(0, LIMITS.explanationMax),
    category: input.category,
    authorId: user.uid,
    authorName: getDisplayName(user),
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return {
      id: ref.id,
      ...payload,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuizQuestion(
  questionId: string,
  updates: {
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
    category: QuizCategory;
  }
): Promise<void> {
  const path = `quizQuestions/${questionId}`;
  try {
    await updateDoc(doc(db, 'quizQuestions', questionId), {
      question: updates.question.trim().slice(0, LIMITS.questionMax),
      options: updates.options.map((o) => o.trim().slice(0, LIMITS.optionMax)) as [
        string,
        string,
        string,
        string,
      ],
      correctIndex: updates.correctIndex,
      explanation: updates.explanation.trim().slice(0, LIMITS.explanationMax),
      category: updates.category,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuizQuestion(questionId: string): Promise<void> {
  const path = `quizQuestions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'quizQuestions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicQuizScores(): Promise<QuizScoreRecord[]> {
  const path = 'quizScores';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          playerId: String(data.playerId || ''),
          playerName: String(data.playerName || 'Friend'),
          score: typeof data.score === 'number' ? data.score : 0,
          total: typeof data.total === 'number' ? data.total : 1,
          percentage: typeof data.percentage === 'number' ? data.percentage : 0,
          mode: String(data.mode || 'Classic Run'),
          isPublic: Boolean(data.isPublic),
          createdAtMs: toMillis(data.createdAt),
        } satisfies QuizScoreRecord;
      })
      .sort((a, b) => b.percentage - a.percentage || b.score - a.score || b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createQuizScore(
  user: User,
  input: { score: number; total: number; mode: string }
): Promise<QuizScoreRecord> {
  const path = 'quizScores';
  const total = Math.max(1, Math.min(100, input.total));
  const score = Math.max(0, Math.min(total, input.score));
  const percentage = Math.round((score / total) * 100);
  const payload = {
    playerId: user.uid,
    playerName: getDisplayName(user),
    score,
    total,
    percentage,
    mode: input.mode.trim().slice(0, 40) || 'Classic Run',
    isPublic: true,
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return {
      id: ref.id,
      ...payload,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteQuizScore(scoreId: string): Promise<void> {
  const path = `quizScores/${scoreId}`;
  try {
    await deleteDoc(doc(db, 'quizScores', scoreId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapChatDoc(id: string, data: Record<string, unknown>): ChatMessageRecord {
  return {
    id,
    text: String(data.text || ''),
    room: (data.room as ChatRoom) || 'General',
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'Friend'),
    authorPhoto: typeof data.authorPhoto === 'string' ? data.authorPhoto : '',
    isPublic: Boolean(data.isPublic),
    createdAtMs: toMillis(data.createdAt),
  };
}

export function subscribeToChatMessages(
  onUpdate: (messages: ChatMessageRecord[]) => void,
  onError?: (error: unknown) => void
): () => void {
  const path = 'chatMessages';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(80)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapChatDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function fetchPublicChatMessages(): Promise<ChatMessageRecord[]> {
  const path = 'chatMessages';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapChatDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendChatMessage(
  user: User,
  input: { text: string; room: ChatRoom }
): Promise<ChatMessageRecord> {
  const path = 'chatMessages';
  const payload = {
    text: input.text.trim().slice(0, LIMITS.chatTextMax),
    room: input.room,
    authorId: user.uid,
    authorName: getDisplayName(user),
    authorPhoto: (user.photoURL || '').slice(0, 500),
    isPublic: true,
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return {
      id: ref.id,
      text: payload.text,
      room: payload.room,
      authorId: payload.authorId,
      authorName: payload.authorName,
      authorPhoto: payload.authorPhoto,
      isPublic: true,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatMessage(chatId: string): Promise<void> {
  const path = `chatMessages/${chatId}`;
  try {
    await deleteDoc(doc(db, 'chatMessages', chatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const AVATAR_COLORS: NoteColor[] = ['butter', 'peach', 'mint', 'skywash', 'lilac'];

export function buildMemberInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'FF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function pickAvatarColor(seed: string): NoteColor {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function buildHandle(name: string, tag: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'friend';
  return `${slug}-${tag}`.slice(0, 50);
}

function makeMemberId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `mem_${Date.now()}_${rand}`;
}

function mapMemberDoc(id: string, data: Record<string, unknown>): MemberProfileRecord {
  const maritalStatus: MaritalStatus =
    data.maritalStatus === 'Married' ? 'Married' : 'Unmarried';
  const rawChildren =
    typeof data.childrenCount === 'number' ? data.childrenCount : 0;
  return {
    id,
    memberId: String(data.memberId || id),
    displayName: String(data.displayName || 'Crew Member'),
    handle: String(data.handle || 'friend'),
    initials: String(data.initials || 'FF'),
    avatarColor: (data.avatarColor as NoteColor) || 'mint',
    memberCode: String(data.memberCode || 'FF-0000'),
    bio: String(data.bio || ''),
    maritalStatus,
    childrenCount: maritalStatus === 'Married' ? Math.max(0, Math.min(20, rawChildren)) : 0,
    remarks: typeof data.remarks === 'string' ? data.remarks : '',
    isPublic: Boolean(data.isPublic),
    createdAtMs: toMillis(data.createdAt),
  };
}

function dedupeAndSortMembers(list: MemberProfileRecord[]): MemberProfileRecord[] {
  const seen = new Set<string>();
  return list
    .filter((m) => {
      if (seen.has(m.memberId)) return false;
      seen.add(m.memberId);
      return true;
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function subscribeToPublicMembers(
  onUpdate: (members: MemberProfileRecord[]) => void,
  onError?: (error: unknown) => void
): () => void {
  const path = 'members';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = dedupeAndSortMembers(
        snap.docs.map((d) => mapMemberDoc(d.id, d.data() as Record<string, unknown>))
      );
      onUpdate(list);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function fetchPublicMembers(): Promise<MemberProfileRecord[]> {
  const path = 'members';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(150)
    );
    const snap = await getDocs(q);
    return dedupeAndSortMembers(
      snap.docs.map((d) => mapMemberDoc(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMemberContactsForAdmin(): Promise<MemberContactRecord[]> {
  const path = 'memberContacts';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        memberId: String(data.memberId || d.id),
        displayName: String(data.displayName || 'Crew Member'),
        mobileNumber: String(data.mobileNumber || ''),
        createdAtMs: toMillis(data.createdAt),
      } satisfies MemberContactRecord;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function registerMemberWithProfile(input: {
  displayName: string;
  mobileNumber: string;
  maritalStatus: MaritalStatus;
  childrenCount: number;
  remarks?: string;
}): Promise<MemberProfileRecord> {
  const cleanName = input.displayName.trim().slice(0, LIMITS.displayNameMax);
  const cleanDigits = input.mobileNumber.replace(/\D/g, '').slice(0, LIMITS.mobileMax);
  const cleanStatus: MaritalStatus =
    input.maritalStatus === 'Married' ? 'Married' : 'Unmarried';
  const cleanChildren =
    cleanStatus === 'Married'
      ? Math.max(0, Math.min(20, Math.floor(Number(input.childrenCount) || 0)))
      : 0;
  const cleanRemarks = (input.remarks || '').trim().slice(0, LIMITS.remarksMax);

  if (cleanName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (cleanDigits.length < LIMITS.mobileMin || cleanDigits.length > LIMITS.mobileMax) {
    throw new Error('Please enter a valid mobile number (7 to 15 digits).');
  }

  const memberId = makeMemberId();
  const tag = cleanDigits.slice(-4).padStart(4, '0');
  const initials = buildMemberInitials(cleanName);
  const avatarColor = pickAvatarColor(cleanName + tag);
  const handle = buildHandle(cleanName, tag);
  const memberCode = `FF-${tag}`;
  const bio = cleanRemarks
    ? cleanRemarks.slice(0, LIMITS.memberBioMax)
    : cleanStatus === 'Married'
      ? `Married${cleanChildren > 0 ? ` · ${cleanChildren} ${cleanChildren === 1 ? 'child' : 'children'}` : ''}`
      : 'Unmarried · Friends Forever crew member';

  const memberRef = doc(db, 'members', memberId);
  const contactRef = doc(db, 'memberContacts', memberId);

  const batch = writeBatch(db);
  batch.set(memberRef, {
    memberId,
    displayName: cleanName,
    handle,
    initials,
    avatarColor,
    memberCode,
    bio,
    maritalStatus: cleanStatus,
    childrenCount: cleanChildren,
    remarks: cleanRemarks,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(contactRef, {
    memberId,
    displayName: cleanName,
    mobileNumber: cleanDigits,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      id: memberId,
      memberId,
      displayName: cleanName,
      handle,
      initials,
      avatarColor,
      memberCode,
      bio,
      maritalStatus: cleanStatus,
      childrenCount: cleanChildren,
      remarks: cleanRemarks,
      isPublic: true,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `members/${memberId}`);
  }
}

export async function updateMemberProfile(
  memberId: string,
  updates: {
    displayName: string;
    bio: string;
    avatarColor: NoteColor;
    maritalStatus: MaritalStatus;
    childrenCount: number;
    remarks: string;
  }
): Promise<void> {
  const path = `members/${memberId}`;
  const cleanStatus: MaritalStatus =
    updates.maritalStatus === 'Married' ? 'Married' : 'Unmarried';
  const cleanChildren =
    cleanStatus === 'Married'
      ? Math.max(0, Math.min(20, Math.floor(Number(updates.childrenCount) || 0)))
      : 0;
  try {
    await updateDoc(doc(db, 'members', memberId), {
      displayName: updates.displayName.trim().slice(0, LIMITS.displayNameMax),
      bio: updates.bio.trim().slice(0, LIMITS.memberBioMax),
      avatarColor: updates.avatarColor,
      maritalStatus: cleanStatus,
      childrenCount: cleanChildren,
      remarks: updates.remarks.trim().slice(0, LIMITS.remarksMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemberAndContact(memberId: string): Promise<void> {
  const path = `members/${memberId}`;
  const batch = writeBatch(db);
  batch.delete(doc(db, 'members', memberId));
  batch.delete(doc(db, 'memberContacts', memberId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
