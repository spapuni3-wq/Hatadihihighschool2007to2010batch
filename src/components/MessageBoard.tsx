import React, { useMemo, useState } from 'react';
import { LogIn, MessageSquarePlus, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatTimestamp } from '../lib/imageUtils';
import {
  LIMITS,
  MESSAGE_MOODS,
  NOTE_COLORS,
  type MessageMood,
  type MessageRecord,
  type NoteColor,
} from '../types/scrapbook';

interface MessageBoardProps {
  messages: MessageRecord[];
  loading: boolean;
  onPostMessage: (input: {
    title: string;
    body: string;
    mood: MessageMood;
    color: NoteColor;
  }) => Promise<void>;
  onDeleteMessage: (message: MessageRecord) => Promise<void>;
}

export function MessageBoard({
  messages,
  loading,
  onPostMessage,
  onDeleteMessage,
}: MessageBoardProps) {
  const { user, isAdmin, signingIn, signInWithGoogle } = useAuth();
  const [moodFilter, setMoodFilter] = useState<'All' | MessageMood>('All');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState<MessageMood>('Nostalgic');
  const [color, setColor] = useState<NoteColor>('butter');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (moodFilter === 'All') return messages;
    return messages.filter((m) => m.mood === moodFilter);
  }, [messages, moodFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      setFormError('Add both a short headline and your note before pinning it.');
      return;
    }
    setSubmitting(true);
    try {
      await onPostMessage({ title: cleanTitle, body: cleanBody, mood, color });
      setTitle('');
      setBody('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save your note.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="messages"
      className="py-16 sm:py-20 bg-gradient-to-b from-[#43145c]/35 via-[#1f1e5a]/35 to-[#0d3b52]/35 border-b border-white/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left column: Sticky note composer */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-amber-300 uppercase tracking-wider">
                Yearbook Wall
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Message Board
              </h2>
              <p className="text-sm text-slate-100/90 leading-relaxed">
                Drop a shoutout, memory, or reunion plan. Every note saves automatically to the
                shared batch database.
              </p>
            </div>

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="zine-card rounded-2xl overflow-hidden bg-gradient-to-br from-amber-50 via-white to-violet-50"
            >
              <div className="h-1.5 w-full rainbow-bar" aria-hidden="true" />
              <div className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="note-title"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Headline
                </label>
                <input
                  id="note-title"
                  type="text"
                  maxLength={LIMITS.titleMax}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Best road trip ever"
                  className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-paper border-2 border-ink rounded-lg placeholder:text-ink-muted/70"
                />
              </div>

              <div>
                <label
                  htmlFor="note-body"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Your Note
                </label>
                <textarea
                  id="note-body"
                  rows={4}
                  maxLength={LIMITS.messageBodyMax}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a memory, roast, or message for the crew..."
                  className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-paper border-2 border-ink rounded-lg resize-y placeholder:text-ink-muted/70"
                />
                <p className="text-[11px] font-mono text-ink-muted text-right mt-1 tabular-nums">
                  {body.length}/{LIMITS.messageBodyMax}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="note-mood"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Tag
                  </label>
                  <select
                    id="note-mood"
                    value={mood}
                    onChange={(e) => setMood(e.target.value as MessageMood)}
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-paper border-2 border-ink rounded-lg cursor-pointer"
                  >
                    {MESSAGE_MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-ink mb-1.5">
                    Paper Color
                  </span>
                  <div className="flex items-center gap-2 pt-1">
                    {NOTE_COLORS.map((swatch) => (
                      <button
                        key={swatch.id}
                        type="button"
                        aria-label={`Select ${swatch.label} note color`}
                        onClick={() => setColor(swatch.id)}
                        className={`w-7 h-7 rounded-md border-2 border-ink cursor-pointer ${swatch.bg} ${
                          color === swatch.id ? 'ring-2 ring-cobalt ring-offset-1 scale-110' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {formError && (
                <p className="text-xs text-coral font-semibold bg-peach border border-coral/40 rounded-md px-3 py-2">
                  {formError}
                </p>
              )}

              {user ? (
                <button
                  type="submit"
                  disabled={submitting}
                  className="zine-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-cobalt text-white font-bold text-sm rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Saving Note...' : 'Pin Note to Board'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={signingIn}
                  className="zine-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-cobalt text-white font-bold text-sm rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{signingIn ? 'Signing in...' : 'Sign in to Post a Note'}</span>
                </button>
              )}
              </div>
            </form>
          </div>

          {/* Right column: Corkboard of taped notes */}
          <div className="lg:col-span-8 space-y-6">
            <div
              role="tablist"
              aria-label="Filter messages by mood"
              className="flex flex-wrap items-center gap-2"
            >
              {(['All', ...MESSAGE_MOODS] as const).map((m, i) => {
                const activeClasses = [
                  'btn-3d-mustard',
                  'btn-3d-coral',
                  'btn-3d-teal',
                  'btn-3d-cobalt',
                  'btn-3d-plum',
                ];
                const active = moodFilter === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMoodFilter(m)}
                    className={`btn-3d ${
                      active ? activeClasses[i % activeClasses.length] : 'btn-3d-white'
                    } min-h-[40px] px-3.5 py-1.5 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap`}
                  >
                    <span>{m}</span>
                  </button>
                );
              })}
            </div>

            {loading && messages.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="zine-card-sm rounded-xl bg-white h-44 animate-pulse"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="zine-card rounded-xl bg-white p-10 text-center space-y-2">
                <p className="font-display text-lg font-bold text-ink">
                  No notes under “{moodFilter}” yet
                </p>
                <p className="text-sm text-ink-muted">
                  Be the first to pin one on the left!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {filtered.map((note, idx) => {
                  const palette =
                    NOTE_COLORS.find((c) => c.id === note.color) || NOTE_COLORS[0];
                  const canDelete =
                    !note.isFeatured &&
                    Boolean(user && (user.uid === note.authorId || isAdmin));

                  return (
                    <article
                      key={note.id}
                      className={`zine-card-sm relative rounded-xl p-5 pt-7 flex flex-col justify-between gap-4 ${palette.bg}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 border border-ink/25 ${
                          idx % 2 === 0 ? '-rotate-2' : 'rotate-2'
                        } ${palette.tape}`}
                      />

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono text-ink-muted">
                          <span>{note.mood}</span>
                          <span>{formatTimestamp(note.createdAtMs)}</span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-ink leading-snug">
                          {note.title}
                        </h3>
                        <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                          {note.body}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-ink/15 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          — {note.authorName}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void onDeleteMessage(note)}
                            aria-label={`Delete note ${note.title}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-ink/30 bg-white/80 text-coral text-xs font-semibold hover:bg-white cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
