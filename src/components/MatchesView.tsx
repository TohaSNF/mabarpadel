import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Minus, Sparkles, CheckCircle2, PauseCircle, UserCog } from 'lucide-react';
import type { Tournament } from '../types/padel';

interface MatchesViewProps {
  tournament: Tournament;
  activeRoundIndex: number;
  readOnly?: boolean;
  onSelectRound: (idx: number) => void;
  onUpdateScore: (
    roundNumber: number,
    matchId: string,
    scoreA: number,
    scoreB: number,
    tennisPointA?: number,
    tennisPointB?: number
  ) => void;
  onReplacePlayer: (
    roundNumber: number,
    matchId: string,
    team: 'A' | 'B',
    slot: 0 | 1,
    newPlayerId: string
  ) => void;
  onGenerateNextRound: () => void;
}

const TENNIS_POINTS = ['0', '15', '30', '40', 'AD'];

function nextTennisPoint(
  pA: number,
  pB: number,
  scorer: 'A' | 'B'
): { pA: number; pB: number; gameWon: 'A' | 'B' | null } {
  if (scorer === 'A') {
    if (pA === 3 && pB === 4) return { pA: 3, pB: 3, gameWon: null }; // AD back to Deuce
    if (pA === 4 || (pA === 3 && pB < 3)) return { pA: 0, pB: 0, gameWon: 'A' };
    return { pA: pA + 1, pB, gameWon: null };
  } else {
    if (pB === 3 && pA === 4) return { pA: 3, pB: 3, gameWon: null }; // AD back to Deuce
    if (pB === 4 || (pB === 3 && pA < 3)) return { pA: 0, pB: 0, gameWon: 'B' };
    return { pA, pB: pB + 1, gameWon: null };
  }
}

export function MatchesView({
  tournament,
  activeRoundIndex,
  readOnly = false,
  onSelectRound,
  onUpdateScore,
  onReplacePlayer,
  onGenerateNextRound,
}: MatchesViewProps) {
  const [editingPlayers, setEditingPlayers] = useState(false);
  const playerMap = new Map(tournament.players.map((p) => [p.id, p.name]));
  const courtMap = new Map(tournament.courts.map((c) => [c.id, c.name]));
  const round = tournament.rounds[activeRoundIndex];

  if (!round) return null;

  const isTennis = tournament.scoringMode === 'tennis';

  const adjustScore = (matchId: string, side: 'A' | 'B', delta: number) => {
    const match = round.matches.find((m) => m.id === matchId);
    if (!match) return;
    const currentA = match.scoreA ?? 0;
    const currentB = match.scoreB ?? 0;

    if (isTennis) {
      if (side === 'A') {
        const nextA = Math.max(0, currentA + delta);
        onUpdateScore(round.number, matchId, nextA, currentB, match.tennisPointA ?? 0, match.tennisPointB ?? 0);
      } else {
        const nextB = Math.max(0, currentB + delta);
        onUpdateScore(round.number, matchId, currentA, nextB, match.tennisPointA ?? 0, match.tennisPointB ?? 0);
      }
      return;
    }

    if (side === 'A') {
      const nextA = Math.max(0, Math.min(tournament.targetScore, currentA + delta));
      const nextB = Math.max(0, tournament.targetScore - nextA);
      onUpdateScore(round.number, matchId, nextA, nextB);
    } else {
      const nextB = Math.max(0, Math.min(tournament.targetScore, currentB + delta));
      const nextA = Math.max(0, tournament.targetScore - nextB);
      onUpdateScore(round.number, matchId, nextA, nextB);
    }
  };

  const addTennisPoint = (matchId: string, side: 'A' | 'B') => {
    const match = round.matches.find((m) => m.id === matchId);
    if (!match) return;
    const res = nextTennisPoint(match.tennisPointA ?? 0, match.tennisPointB ?? 0, side);
    const nextA = (match.scoreA ?? 0) + (res.gameWon === 'A' ? 1 : 0);
    const nextB = (match.scoreB ?? 0) + (res.gameWon === 'B' ? 1 : 0);
    onUpdateScore(round.number, matchId, nextA, nextB, res.pA, res.pB);
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectRound(Math.max(0, activeRoundIndex - 1))}
            disabled={activeRoundIndex === 0}
            className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:border-slate-500 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="px-3 text-center">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">Round</div>
            <div className="text-lg font-bold text-white">
              {round.number} <span className="text-sm font-normal text-slate-500">/ {tournament.rounds.length}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectRound(Math.min(tournament.rounds.length - 1, activeRoundIndex + 1))}
            disabled={activeRoundIndex === tournament.rounds.length - 1}
            className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:border-slate-500 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingPlayers((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                editingPlayers
                  ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
              }`}
            >
              <UserCog className="h-4 w-4" />
              {editingPlayers ? 'Selesai Ubah' : 'Ubah Pemain'}
            </button>

            <button
              type="button"
              onClick={onGenerateNextRound}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              Generate Round {tournament.rounds.length + 1}
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {round.matches.map((match) => {
          const scoreA = match.scoreA ?? 0;
          const scoreB = match.scoreB ?? 0;
          const total = scoreA + scoreB;
          const isComplete = isTennis
            ? scoreA >= tournament.targetScore || scoreB >= tournament.targetScore
            : match.completed || total === tournament.targetScore;
          const courtName = courtMap.get(match.courtId) ?? 'Court';
          const tpA = TENNIS_POINTS[match.tennisPointA ?? 0] ?? '0';
          const tpB = TENNIS_POINTS[match.tennisPointB ?? 0] ?? '0';

          return (
            <div
              key={match.id}
              className={`rounded-2xl border p-5 transition ${
                isComplete
                  ? 'border-emerald-500/40 bg-emerald-950/10'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  {courtName}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  {isComplete ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Selesai</span>
                    </>
                  ) : (
                    <span>
                      {isTennis ? `First to ${tournament.targetScore} games` : `Target ${tournament.targetScore} poin`}
                    </span>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                {/* Team A */}
                <div className="space-y-3 rounded-xl bg-slate-950/70 p-3 text-center">
                  <div className="space-y-1.5 text-sm font-semibold text-white">
                    {([0, 1] as const).map((slot) =>
                      editingPlayers ? (
                        <select
                          key={slot}
                          value={match.teamA[slot]}
                          onChange={(e) => onReplacePlayer(round.number, match.id, 'A', slot, e.target.value)}
                          className="w-full rounded-lg border border-emerald-500/40 bg-slate-900 px-2 py-1 text-center text-xs font-semibold text-white outline-none focus:border-emerald-400"
                        >
                          {tournament.players.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div key={slot}>{playerMap.get(match.teamA[slot]) ?? '?'}</div>
                      )
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => adjustScore(match.id, 'A', -1)}
                        className="no-print rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                    )}
                    <span className="w-10 text-2xl font-extrabold text-emerald-400">{scoreA}</span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => adjustScore(match.id, 'A', 1)}
                        className="no-print rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-500"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {isTennis && !readOnly && (
                    <button
                      type="button"
                      onClick={() => addTennisPoint(match.id, 'A')}
                      className="no-print w-full rounded-lg border border-emerald-500/40 bg-emerald-500/15 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      + Poin ({tpA})
                    </button>
                  )}
                </div>

                <div className="text-xs font-bold uppercase text-slate-500">VS</div>

                {/* Team B */}
                <div className="space-y-3 rounded-xl bg-slate-950/70 p-3 text-center">
                  <div className="space-y-1.5 text-sm font-semibold text-white">
                    {([0, 1] as const).map((slot) =>
                      editingPlayers ? (
                        <select
                          key={slot}
                          value={match.teamB[slot]}
                          onChange={(e) => onReplacePlayer(round.number, match.id, 'B', slot, e.target.value)}
                          className="w-full rounded-lg border border-sky-500/40 bg-slate-900 px-2 py-1 text-center text-xs font-semibold text-white outline-none focus:border-sky-400"
                        >
                          {tournament.players.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div key={slot}>{playerMap.get(match.teamB[slot]) ?? '?'}</div>
                      )
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => adjustScore(match.id, 'B', -1)}
                        className="no-print rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                    )}
                    <span className="w-10 text-2xl font-extrabold text-sky-400">{scoreB}</span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => adjustScore(match.id, 'B', 1)}
                        className="no-print rounded-lg bg-sky-600 p-1.5 text-white hover:bg-sky-500"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {isTennis && !readOnly && (
                    <button
                      type="button"
                      onClick={() => addTennisPoint(match.id, 'B')}
                      className="no-print w-full rounded-lg border border-sky-500/40 bg-sky-500/15 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
                    >
                      + Poin ({tpB})
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {round.sittingOut.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <PauseCircle className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="font-semibold">Istirahat (Sitting Out):</span>
          {round.sittingOut.map((id) => (
            <span key={id} className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-medium">
              {playerMap.get(id) ?? '?'}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
