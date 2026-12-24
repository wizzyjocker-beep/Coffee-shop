import { FormEvent, useEffect, useState } from 'react';
import {
  formatDateFr,
  MemberCard,
  PrivateProfile,
  TRANSACTION_LABELS,
  TransactionRecord,
} from '../lib/types';

interface HistoryViewProps {
  card: MemberCard;
  profile: PrivateProfile | null;
  transactions: TransactionRecord[];
  onSaveProfile: (displayName: string, phone: string) => Promise<void>;
}

export function HistoryView({
  card,
  profile,
  transactions,
  onSaveProfile,
}: HistoryViewProps) {
  const [displayName, setDisplayName] = useState(card.displayName);
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDisplayName(card.displayName);
  }, [card.displayName]);

  useEffect(() => {
    setPhone(profile?.phone || '');
  }, [profile?.phone]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveProfile(displayName, phone);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-12">
      <div className="border-b border-[#E5E5E0] pb-6">
        <p className="text-xs font-medium text-[#5C5C57] mb-1.5">Suivi personnel</p>
        <h1 className="font-display text-3xl lg:text-4xl text-[#161616] tracking-tight">
          Historique & profil
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Ledger Table */}
        <section className="lg:col-span-8">
          <h2 className="font-display text-xl text-[#161616] mb-4">
            Mouvements sur votre carte
          </h2>
          {transactions.length === 0 ? (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-8 text-sm text-[#5C5C57]">
              Aucun mouvement enregistré pour le moment.
            </div>
          ) : (
            <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E0] text-xs font-medium text-[#5C5C57]">
                    <th className="py-3 px-4">Opération</th>
                    <th className="py-3 px-4 text-right">Tampons</th>
                    <th className="py-3 px-4 text-right">Points</th>
                    <th className="py-3 px-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0] text-sm">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#F8F8F6]/70">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#161616]">
                          {TRANSACTION_LABELS[tx.type]}
                        </p>
                        <p className="text-xs text-[#5C5C57] mt-0.5">{tx.note}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {tx.stampsDelta === 0
                          ? '—'
                          : tx.stampsDelta > 0
                          ? `+${tx.stampsDelta}`
                          : tx.stampsDelta}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                          tx.pointsDelta > 0
                            ? 'text-[#1E4D3B]'
                            : tx.pointsDelta < 0
                            ? 'text-[#B45309]'
                            : 'text-[#5C5C57]'
                        }`}
                      >
                        {tx.pointsDelta === 0
                          ? '—'
                          : tx.pointsDelta > 0
                          ? `+${tx.pointsDelta}`
                          : tx.pointsDelta}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-[#5C5C57] whitespace-nowrap">
                        {formatDateFr(tx.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Private Profile Settings */}
        <section className="lg:col-span-4">
          <h2 className="font-display text-xl text-[#161616] mb-4">
            Informations membre
          </h2>
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-5"
          >
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-medium text-[#5C5C57] mb-1.5"
              >
                Nom affiché sur la carte
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={80}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616] focus:outline-none focus:ring-2 focus:ring-[#1E4D3B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1.5">
                E-mail (privé)
              </label>
              <input
                type="email"
                readOnly
                value={profile?.email || ''}
                className="w-full px-3.5 py-2 text-sm bg-[#F0F0EC] border border-[#E5E5E0] rounded-md text-[#5C5C57]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-medium text-[#5C5C57] mb-1.5"
              >
                Téléphone (optionnel, privé)
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={32}
                placeholder="+212 6 00 00 00 00"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616] focus:outline-none focus:ring-2 focus:ring-[#1E4D3B]"
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
              {savedNotice && (
                <span className="text-xs font-medium text-[#1E4D3B]">
                  Profil mis à jour
                </span>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
