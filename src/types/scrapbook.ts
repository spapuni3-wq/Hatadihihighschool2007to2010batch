export type PhotoCategory =
  | 'Campus Days'
  | 'Road Trips'
  | 'Festivals'
  | 'Reunions'
  | 'Throwbacks';

export const PHOTO_CATEGORIES: PhotoCategory[] = [
  'Campus Days',
  'Road Trips',
  'Festivals',
  'Reunions',
  'Throwbacks',
];

export type MessageMood =
  | 'Nostalgic'
  | 'Roast'
  | 'Shoutout'
  | 'Inside Joke'
  | 'Reunion Plan';

export const MESSAGE_MOODS: MessageMood[] = [
  'Nostalgic',
  'Shoutout',
  'Inside Joke',
  'Roast',
  'Reunion Plan',
];

export type NoteColor = 'butter' | 'peach' | 'mint' | 'skywash' | 'lilac';

export const NOTE_COLORS: { id: NoteColor; label: string; bg: string; tape: string }[] = [
  { id: 'butter', label: 'Kodak Yellow', bg: 'bg-[#FFF3C4]', tape: 'bg-[#F4B400]/75' },
  { id: 'peach', label: 'Sunset Coral', bg: 'bg-[#FFE3E6]', tape: 'bg-[#E84855]/70' },
  { id: 'mint', label: 'Arcade Mint', bg: 'bg-[#D7F3EF]', tape: 'bg-[#008F8C]/70' },
  { id: 'skywash', label: 'Sky Blue', bg: 'bg-[#DDE7FF]', tape: 'bg-[#2B59C3]/70' },
  { id: 'lilac', label: 'Grape Fizz', bg: 'bg-[#ECE2FB]', tape: 'bg-[#6B3FA0]/70' },
];

export type QuizCategory =
  | 'Photo Memory'
  | 'Campus Lore'
  | 'Road Trips'
  | 'Inside Jokes';

export const QUIZ_CATEGORIES: QuizCategory[] = [
  'Photo Memory',
  'Campus Lore',
  'Road Trips',
  'Inside Jokes',
];

export const LIMITS = {
  titleMax: 80,
  captionMax: 320,
  locationMax: 80,
  dateTakenMax: 40,
  fileNameMax: 120,
  imageSourceMax: 550000,
  messageBodyMax: 600,
  questionMax: 220,
  optionMax: 100,
  explanationMax: 240,
  displayNameMax: 80,
  chatTextMax: 500,
  memberBioMax: 180,
  remarksMax: 300,
  mobileMin: 7,
  mobileMax: 15,
} as const;

export type MaritalStatus = 'Married' | 'Unmarried';

export type ChatRoom =
  | 'General'
  | 'Road Trips'
  | 'Reunion Plans'
  | 'Throwbacks';

export const CHAT_ROOMS: ChatRoom[] = [
  'General',
  'Road Trips',
  'Reunion Plans',
  'Throwbacks',
];

export interface ChatMessageRecord {
  id: string;
  text: string;
  room: ChatRoom;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  isPublic: boolean;
  createdAtMs: number;
}

export interface MemberProfileRecord {
  id: string;
  memberId: string;
  displayName: string;
  handle: string;
  initials: string;
  avatarColor: NoteColor;
  memberCode: string;
  bio: string;
  maritalStatus?: MaritalStatus;
  childrenCount?: number;
  remarks?: string;
  isPublic: boolean;
  createdAtMs: number;
}

export interface MemberContactRecord {
  memberId: string;
  displayName: string;
  mobileNumber: string;
  createdAtMs: number;
}

export interface PhotoRecord {
  id: string;
  title: string;
  caption: string;
  category: PhotoCategory;
  dateTaken: string;
  location: string;
  imageSource: string;
  imageType: 'upload' | 'url' | 'featured';
  fileName: string;
  authorId: string;
  authorName: string;
  likesCount: number;
  isPublic: boolean;
  createdAtMs: number;
  isFeatured?: boolean;
}

export interface MessageRecord {
  id: string;
  title: string;
  body: string;
  mood: MessageMood;
  color: NoteColor;
  authorId: string;
  authorName: string;
  isPublic: boolean;
  createdAtMs: number;
  isFeatured?: boolean;
}

export interface QuizQuestionRecord {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  category: QuizCategory;
  photoRef?: string;
  photoCaption?: string;
  authorId: string;
  authorName: string;
  isPublic: boolean;
  createdAtMs: number;
  isFeatured?: boolean;
}

export interface QuizScoreRecord {
  id: string;
  playerId: string;
  playerName: string;
  score: number;
  total: number;
  percentage: number;
  mode: string;
  isPublic: boolean;
  createdAtMs: number;
}
