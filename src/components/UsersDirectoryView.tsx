import { useState } from 'react';
import { Users, Phone, UserPlus, Pencil, Trash2, Check, X } from 'lucide-react';
import type { UserAccount } from '../types/padel';
import { normalizePhone } from '../utils/storage';

interface UsersDirectoryViewProps {
  users: UserAccount[];
  onUpdateUser: (userId: string, name: string, phone: string) => { error?: string };
  onDeleteUser: (userId: string) => void;
}

export function UsersDirectoryView({
  users,
  onUpdateUser,
  onDeleteUser,
}: UsersDirectoryViewProps) {
  const registeredUsers = users.filter((u) => u.role === 'user');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [error, setError] = useState('');

  const startEdit = (u: UserAccount) => {
    setEditingId(u.id);
    setEditName(u.name);
    setEditPhone(u.phone);
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setError('');
  };

  const saveEdit = (userId: string) => {
    const cleanName = editName.trim();
    const cleanPhone = normalizePhone(editPhone);
    if (!cleanName) {
      setError('Nama tidak boleh kosong.');
      return;
    }
    if (cleanPhone.length < 6) {
      setError('Nomor HP minimal 6 digit.');
      return;
    }
    const res = onUpdateUser(userId, cleanName, cleanPhone);
    if (res.error) {
      setError(res.error);
      return;
    }
    setEditingId(null);
    setError('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-2 text-white">
          <Users className="h-5 w-5 text-emerald-400" />
          <h3 className="font-semibold">Daftar User Terdaftar ({registeredUsers.length})</h3>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
          <UserPlus className="h-3.5 w-3.5" />
          Admin dapat ubah & hapus user
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Nama Pemain</th>
                <th className="px-4 py-3">Nomor HP</th>
                <th className="px-3 py-3 text-center">Gender</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {registeredUsers.map((u, idx) => {
                const isEditing = editingId === u.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-emerald-500/50 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                        />
                      ) : (
                        <span className="font-semibold text-white">{u.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          type="tel"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full rounded-lg border border-emerald-500/50 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-emerald-400"
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                          <Phone className="h-3.5 w-3.5 text-emerald-400" />
                          {u.phone}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.gender === 'F'
                            ? 'bg-pink-500/15 text-pink-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {u.gender === 'F' ? 'F' : 'M'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => saveEdit(u.id)}
                            className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300 hover:bg-emerald-500/30"
                            title="Simpan"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                            title="Batal"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(u)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-300"
                            title="Edit nama & HP"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                            title="Hapus user"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {registeredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    Belum ada user yang mendaftar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
