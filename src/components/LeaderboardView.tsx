import { useState } from 'react';
import { Trophy, Printer, Download, Share2, Check } from 'lucide-react';
import type { Tournament } from '../types/padel';
import { calculateStandings, formatLabel } from '../utils/matchmaker';

interface LeaderboardViewProps {
  tournament: Tournament;
}

export function LeaderboardView({ tournament }: LeaderboardViewProps) {
  const [copied, setCopied] = useState(false);
  const standings = calculateStandings(tournament.players, tournament.rounds);

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(tournament, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tournament.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    const lines = [
      `🏆 ${tournament.name} (${formatLabel(tournament.format)})`,
      `Round: ${tournament.rounds.length} | Target: ${tournament.targetScore} poin`,
      '',
      ...standings.map(
        (s) =>
          `${s.rank}. ${s.name} — ${s.pointsFor} pts (${s.wins}W/${s.losses}L/${s.draws}D, diff ${s.pointDiff >= 0 ? '+' : ''}${s.pointDiff})`
      ),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-2 text-white">
          <Trophy className="h-5 w-5 text-amber-400" />
          <h3 className="font-semibold">Live Leaderboard</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? 'Tersalin!' : 'Salin Klasemen'}
          </button>
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-500"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak PDF
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3 text-center">#</th>
                <th className="px-4 py-3">Pemain</th>
                <th className="px-3 py-3 text-center">Main</th>
                <th className="px-3 py-3 text-center">M</th>
                <th className="px-3 py-3 text-center">K</th>
                <th className="px-3 py-3 text-center">S</th>
                <th className="px-3 py-3 text-center">Poin</th>
                <th className="px-3 py-3 text-center">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {standings.map((s) => (
                <tr key={s.playerId} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 text-center font-bold">
                    {s.rank === 1 ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
                        1
                      </span>
                    ) : s.rank === 2 ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-400/20 text-slate-200">
                        2
                      </span>
                    ) : s.rank === 3 ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-500/20 text-orange-400">
                        3
                      </span>
                    ) : (
                      <span className="text-slate-400">{s.rank}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-white">{s.name}</td>
                  <td className="px-3 py-3 text-center text-slate-300">{s.played}</td>
                  <td className="px-3 py-3 text-center text-emerald-400">{s.wins}</td>
                  <td className="px-3 py-3 text-center text-rose-400">{s.losses}</td>
                  <td className="px-3 py-3 text-center text-slate-400">{s.draws}</td>
                  <td className="px-3 py-3 text-center font-bold text-white">{s.pointsFor}</td>
                  <td
                    className={`px-3 py-3 text-center font-semibold ${
                      s.pointDiff > 0 ? 'text-emerald-400' : s.pointDiff < 0 ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    {s.pointDiff > 0 ? `+${s.pointDiff}` : s.pointDiff}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
