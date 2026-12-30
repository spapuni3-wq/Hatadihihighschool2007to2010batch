import { useMemo, useState } from 'react';
import { Database, Search, UserPlus } from 'lucide-react';
import { formatTimestamp } from '../lib/imageUtils';
import { NOTE_COLORS, type MemberProfileRecord } from '../types/scrapbook';

interface FriendsDatabaseSectionProps {
  members: MemberProfileRecord[];
  loading: boolean;
  onOpenRegister: () => void;
}

function getPalette(colorId: string) {
  return NOTE_COLORS.find((c) => c.id === colorId) || NOTE_COLORS[0];
}

export function FriendsDatabaseSection({
  members,
  loading,
  onOpenRegister,
}: FriendsDatabaseSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Married' | 'Unmarried'>('All');

  const uniqueMembers = useMemo(() => {
    const seenIds = new Set<string>();
    const seenKeys = new Set<string>();
    const result: MemberProfileRecord[] = [];
    for (const m of members) {
      const normalizedName = m.displayName.trim().toLowerCase().replace(/\s+/g, ' ');
      const dedupeKey = `${normalizedName}|${(m.memberCode || '').trim().toUpperCase()}`;
      if (m.memberId && seenIds.has(m.memberId)) continue;
      if (normalizedName && seenKeys.has(dedupeKey)) continue;
      if (m.memberId) seenIds.add(m.memberId);
      if (normalizedName) seenKeys.add(dedupeKey);
      result.push(m);
    }
    return result;
  }, [members]);

  const marriedCount = useMemo(
    () => uniqueMembers.filter((m) => m.maritalStatus === 'Married').length,
    [uniqueMembers]
  );
  const unmarriedCount = useMemo(
    () => uniqueMembers.filter((m) => m.maritalStatus !== 'Married').length,
    [uniqueMembers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return uniqueMembers.filter((m) => {
      const status = m.maritalStatus === 'Married' ? 'Married' : 'Unmarried';
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        (m.remarks || '').toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q)
      );
    });
  }, [uniqueMembers, search, statusFilter]);

  return (
    <section
      id="friends-db"
      className="py-14 sm:py-18 bg-gradient-to-b from-[#0b3b5a]/40 via-[#1b1f54]/35 to-[#311657]/40 border-b border-white/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-7">
        {/* Header card */}
        <div className="zine-card rounded-2xl overflow-hidden bg-gradient-to-r from-cyan-50 via-white to-blue-50 border-2 border-cyan-300/90">
          <div className="h-1.5 w-full rainbow-bar" aria-hidden="true" />
          <div className="p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <p className="font-mono text-xs font-bold text-cobalt uppercase tracking-wider flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Our Friend Database · All Registered Friends</span>
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                Our Friend Database
              </h2>
              <p className="text-sm sm:text-base text-ink-muted max-w-[60ch]">
                Every friend who completes the Register form appears here automatically by name.
                Phone numbers stay private with the admin.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenRegister}
              className="btn-3d btn-3d-teal self-start md:self-auto min-h-[48px] inline-flex items-center gap-2 px-6 py-3 font-bold text-sm rounded-xl cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-5 h-5" aria-hidden="true" />
              <span>Register</span>
            </button>
          </div>
        </div>

        {/* Summary counts + controls */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="zine-card-sm rounded-xl bg-gradient-to-br from-amber-200 via-yellow-200 to-amber-300 px-2.5 py-2.5 sm:px-5 sm:py-4 min-w-0">
            <p className="text-[10px] sm:text-xs font-bold text-amber-950/80 truncate">Total Friends</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-0.5">
              {uniqueMembers.length}
            </p>
          </div>
          <div className="zine-card-sm rounded-xl bg-gradient-to-br from-rose-200 via-pink-200 to-rose-300 px-2.5 py-2.5 sm:px-5 sm:py-4 min-w-0">
            <p className="text-[10px] sm:text-xs font-bold text-rose-950/80 truncate">Married</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-0.5">
              {marriedCount}
            </p>
          </div>
          <div className="zine-card-sm rounded-xl bg-gradient-to-br from-emerald-200 via-teal-200 to-cyan-300 px-2.5 py-2.5 sm:px-5 sm:py-4 min-w-0">
            <p className="text-[10px] sm:text-xs font-bold text-teal-950/80 truncate">Unmarried</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-0.5">
              {unmarriedCount}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
            {(['All', 'Married', 'Unmarried'] as const).map((status) => {
              const active = statusFilter === status;
              const cls = active
                ? status === 'Married'
                  ? 'btn-3d-coral'
                  : status === 'Unmarried'
                    ? 'btn-3d-teal'
                    : 'btn-3d-cobalt'
                : 'btn-3d-white';
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`btn-3d ${cls} min-h-[42px] sm:min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap`}
                >
                  <span>{status}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search friend name..."
              aria-label="Search Our Friend Database"
              className="w-full min-h-[44px] sm:min-h-[42px] pl-9 pr-3 py-2 text-base sm:text-sm bg-white border-2 border-ink rounded-xl placeholder:text-ink-muted/70"
            />
          </div>
        </div>

        {/* Friend list */}
        {loading && uniqueMembers.length === 0 ? (
          <div className="zine-card rounded-2xl bg-white p-8 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-paper-alt animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="zine-card rounded-2xl bg-white p-8 sm:p-10 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-xl border-2 border-ink bg-butter flex items-center justify-center">
              <Database className="w-6 h-6 text-ink" aria-hidden="true" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink">
              {uniqueMembers.length === 0 ? 'No friends registered yet' : 'No matching friend found'}
            </h3>
            <p className="text-sm text-ink-muted max-w-md mx-auto">
              {uniqueMembers.length === 0
                ? 'Tap Register to add your name, mobile number, marital status, and remarks to Our Friend Database.'
                : 'Try clearing the search or filter.'}
            </p>
            <button
              type="button"
              onClick={
                uniqueMembers.length === 0
                  ? onOpenRegister
                  : () => {
                      setSearch('');
                      setStatusFilter('All');
                    }
              }
              className="btn-3d btn-3d-mustard inline-flex items-center gap-2 px-5 py-2.5 font-bold text-sm rounded-xl cursor-pointer"
            >
              <span>{uniqueMembers.length === 0 ? 'Register First Friend' : 'Show All Friends'}</span>
            </button>
          </div>
        ) : (
          <div className="zine-card rounded-2xl bg-white overflow-hidden">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 border-b-2 border-ink font-mono text-xs text-white">
                  <tr>
                    <th className="px-5 py-3.5">#</th>
                    <th className="px-5 py-3.5">Friend Name</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-center">Children</th>
                    <th className="px-5 py-3.5">Remarks</th>
                    <th className="px-5 py-3.5 text-right">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/12">
                  {filtered.map((friend, idx) => {
                    const palette = getPalette(friend.avatarColor);
                    const isMarried = friend.maritalStatus === 'Married';
                    return (
                      <tr
                        key={friend.id}
                        className={`${idx % 2 === 1 ? 'bg-skywash/25' : 'bg-white'} hover:bg-butter/40 transition-colors`}
                      >
                        <td className="px-5 py-3.5 font-mono text-xs text-ink-muted tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-9 h-9 rounded-lg border-2 border-ink flex items-center justify-center font-display text-xs font-bold text-ink shrink-0 ${palette.bg}`}
                            >
                              {friend.initials}
                            </span>
                            <span className="font-display text-base font-bold text-ink">
                              {friend.displayName}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-semibold whitespace-nowrap">
                          <span className={isMarried ? 'text-coral' : 'text-teal'}>
                            {isMarried ? 'Married' : 'Unmarried'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center font-mono text-xs tabular-nums">
                          {isMarried ? friend.childrenCount ?? 0 : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-ink-muted max-w-xs truncate">
                          {friend.remarks || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                          {formatTimestamp(friend.createdAtMs)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked easy-read cards */}
            <div className="md:hidden divide-y-2 divide-ink/12">
              {filtered.map((friend, idx) => {
                const palette = getPalette(friend.avatarColor);
                const isMarried = friend.maritalStatus === 'Married';
                return (
                  <div key={friend.id} className="p-4 space-y-2">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-10 h-10 rounded-xl border-2 border-ink flex items-center justify-center font-display text-sm font-bold text-ink shrink-0 ${palette.bg}`}
                      >
                        {friend.initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-base font-bold text-ink truncate">
                          {idx + 1}. {friend.displayName}
                        </p>
                        <p className="font-mono text-xs text-ink-muted">
                          <span className={isMarried ? 'text-coral font-bold' : 'text-teal font-bold'}>
                            {isMarried ? 'Married' : 'Unmarried'}
                          </span>
                          {isMarried && (
                            <span className="tabular-nums">
                              {' '}
                              · {friend.childrenCount ?? 0}{' '}
                              {(friend.childrenCount ?? 0) === 1 ? 'child' : 'children'}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    {friend.remarks && (
                      <p className="text-xs text-ink-muted leading-relaxed pl-[52px] break-words">
                        {friend.remarks}
                      </p>
                    )}
                    <p className="font-mono text-[11px] text-ink-muted/80 pl-[52px] tabular-nums">
                      Added {formatTimestamp(friend.createdAtMs)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
