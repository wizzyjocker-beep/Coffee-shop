import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Coffee, Gift, Search, X } from 'lucide-react';
import {
  awardStampsAndPoints,
  loadPendingRedemptions,
  loadRecentMembers,
  lookupMemberByCode,
  processVoucher,
  redeemFreeCoffeeStampCard,
} from '../lib/loyaltyService';
import {
  formatDateFr,
  formatMemberCode,
  MemberCard,
  Redemption,
  sanitizeCode,
  ShopConfig,
} from '../lib/types';

interface BaristaViewProps {
  config: ShopConfig;
  staffId: string;
  staffName: string;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

export function BaristaView({
  config,
  staffId,
  staffName,
  onNotify,
}: BaristaViewProps) {
  const [codeInput, setCodeInput] = useState('');
  const [selectedCard, setSelectedCard] = useState<MemberCard | null>(null);
  const [members, setMembers] = useState<MemberCard[]>([]);
  const [pendingVouchers, setPendingVouchers] = useState<Redemption[]>([]);
  const [memberFilter, setMemberFilter] = useState('');
  const [customPoints, setCustomPoints] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const refreshQueue = useCallback(async () => {
    setLoading(true);
    try {
      const [mList, vList] = await Promise.all([
        loadRecentMembers(40),
        loadPendingRedemptions(),
      ]);
      setMembers(mList);
      setPendingVouchers(vList);
    } catch {
      onNotify('Impossible de charger la file du comptoir.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeCode(codeInput);
    if (cleaned.length < 4) {
      onNotify('Saisissez un code membre valide (ex. KW4829).', 'error');
      return;
    }
    setBusyAction('lookup');
    try {
      const found = await lookupMemberByCode(cleaned);
      if (!found) {
        onNotify(`Aucune carte trouvée pour le code ${cleaned}.`, 'error');
        return;
      }
      setSelectedCard(found);
      setCodeInput('');
    } catch {
      onNotify('Erreur lors de la recherche.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAward = async (stampsDelta: number, pointsDelta: number, note: string) => {
    if (!selectedCard) return;
    setBusyAction(`award-${stampsDelta}-${pointsDelta}`);
    try {
      await awardStampsAndPoints({
        card: selectedCard,
        stampsDelta,
        pointsDelta,
        note,
        staffId,
        staffName,
      });
      const updated = await lookupMemberByCode(selectedCard.memberCode);
      if (updated) {
        setSelectedCard(updated);
        setMembers((prev) =>
          prev.map((m) => (m.userId === updated.userId ? updated : m))
        );
      }
      setCustomPoints('');
      setCustomNote('');
      onNotify(
        stampsDelta > 0
          ? `+${stampsDelta} tampon et +${pointsDelta} pts ajoutés à ${selectedCard.displayName}.`
          : `+${pointsDelta} pts ajoutés à ${selectedCard.displayName}.`,
        'success'
      );
    } catch {
      onNotify('Impossible de mettre à jour la carte client.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRedeemFreeCoffee = async () => {
    if (!selectedCard) return;
    setBusyAction('free-coffee');
    try {
      await redeemFreeCoffeeStampCard({
        card: selectedCard,
        stampsTarget: config.stampsTarget,
        staffId,
        staffName,
      });
      const updated = await lookupMemberByCode(selectedCard.memberCode);
      if (updated) {
        setSelectedCard(updated);
        setMembers((prev) =>
          prev.map((m) => (m.userId === updated.userId ? updated : m))
        );
      }
      onNotify(`Café offert validé pour ${selectedCard.displayName}.`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Erreur lors de la validation.',
        'error'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleVoucherAction = async (voucher: Redemption, action: 'redeem' | 'cancel') => {
    setBusyAction(`voucher-${voucher.id}`);
    try {
      await processVoucher({
        redemption: voucher,
        action,
        staffId,
        staffName,
      });
      setPendingVouchers((prev) => prev.filter((v) => v.id !== voucher.id));
      if (selectedCard && selectedCard.userId === voucher.userId) {
        const refreshed = await lookupMemberByCode(selectedCard.memberCode);
        if (refreshed) setSelectedCard(refreshed);
      }
      onNotify(
        action === 'redeem'
          ? `Bon ${voucher.voucherCode} validé.`
          : `Bon ${voucher.voucherCode} annulé et remboursé.`,
        'success'
      );
    } catch {
      onNotify('Impossible de traiter ce bon.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCustomPointsSubmit = (e: FormEvent) => {
    e.preventDefault();
    const pts = parseInt(customPoints, 10);
    if (!Number.isFinite(pts) || pts <= 0 || pts > 10000) {
      onNotify('Entrez un nombre de points entre 1 et 10 000.', 'error');
      return;
    }
    void handleAward(0, pts, customNote || 'Points ajoutés au comptoir');
  };

  const filteredMembers = memberFilter.trim()
    ? members.filter(
        (m) =>
          m.displayName.toLowerCase().includes(memberFilter.toLowerCase()) ||
          m.memberCode.toLowerCase().includes(memberFilter.toLowerCase())
      )
    : members;

  const canFreeCoffee =
    selectedCard !== null && selectedCard.stamps >= config.stampsTarget;

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5C5C57] mb-1.5">
            Espace équipe
            <span aria-hidden="true" className="mx-2">·</span>
            {config.shopName}
          </p>
          <h1 className="font-display text-3xl lg:text-4xl text-[#161616] tracking-tight">
            Comptoir barista
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void refreshQueue()}
          className="self-start md:self-auto px-4 py-2 text-sm font-medium text-[#161616] bg-white border border-[#D4D4CE] rounded-md hover:bg-[#F0F0EC] cursor-pointer whitespace-nowrap shrink-0"
        >
          Actualiser
        </button>
      </div>

      {/* Main Split: Lookup + Active Card Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 space-y-6">
          {/* Code Lookup Form */}
          <form
            onSubmit={handleLookup}
            className="bg-white border border-[#E5E5E0] rounded-lg p-5 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#787872] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Saisir ou scanner le code membre (ex. KW4829)"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono uppercase bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616] focus:outline-none focus:ring-2 focus:ring-[#1E4D3B]"
              />
            </div>
            <button
              type="submit"
              disabled={busyAction === 'lookup'}
              className="px-5 py-2.5 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {busyAction === 'lookup' ? 'Recherche…' : 'Trouver le client'}
            </button>
          </form>

          {/* Selected Customer Terminal */}
          {selectedCard ? (
            <div className="bg-white border border-[#1E4D3B]/40 rounded-xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-[#5C5C57] mb-1">
                    {formatMemberCode(selectedCard.memberCode)}
                    <span aria-hidden="true" className="mx-2 font-sans">·</span>
                    <span className="font-sans">Statut {selectedCard.tier}</span>
                  </p>
                  <h2 className="font-display text-2xl text-[#161616]">
                    {selectedCard.displayName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCard(null)}
                  aria-label="Fermer la fiche client"
                  className="p-1.5 text-[#5C5C57] hover:text-[#161616] hover:bg-[#F0F0EC] rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-6 py-4 border-y border-[#E5E5E0]">
                <div>
                  <p className="text-xs text-[#5C5C57]">Tampons sur la carte</p>
                  <p className="font-mono text-2xl font-semibold text-[#161616] tabular-nums mt-0.5">
                    {selectedCard.stamps} / {config.stampsTarget}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5C5C57]">Points disponibles</p>
                  <p className="font-mono text-2xl font-semibold text-[#1E4D3B] tabular-nums mt-0.5">
                    {selectedCard.points.toLocaleString('fr-FR')} pts
                  </p>
                </div>
              </div>

              {/* 1-tap Stamp Actions */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#5C5C57]">Actions rapides</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void handleAward(1, config.pointsPerStamp, 'Boisson commandée au comptoir')
                    }
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#1E4D3B] text-white text-sm font-medium rounded-md hover:bg-[#163A2C] cursor-pointer disabled:opacity-60"
                  >
                    <Coffee className="w-4 h-4" />
                    +1 tampon (+{config.pointsPerStamp} pts)
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void handleAward(
                        2,
                        config.pointsPerStamp * 2,
                        '2 boissons commandées au comptoir'
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-white border border-[#1E4D3B] text-[#1E4D3B] text-sm font-medium rounded-md hover:bg-[#1E4D3B]/5 cursor-pointer disabled:opacity-60"
                  >
                    +2 tampons (+{config.pointsPerStamp * 2} pts)
                  </button>
                </div>

                {canFreeCoffee && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleRedeemFreeCoffee()}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#152920] text-[#E5C98E] text-sm font-medium rounded-md hover:bg-[#1E3B2E] cursor-pointer disabled:opacity-60"
                  >
                    <Gift className="w-4 h-4" />
                    Valider le café offert ({config.stampsTarget} tampons)
                  </button>
                )}
              </div>

              {/* Custom Points Form */}
              <form
                onSubmit={handleCustomPointsSubmit}
                className="pt-4 border-t border-[#E5E5E0] grid grid-cols-1 sm:grid-cols-12 gap-3"
              >
                <input
                  type="number"
                  min={1}
                  max={10000}
                  placeholder="Points (ex. 40)"
                  value={customPoints}
                  onChange={(e) => setCustomPoints(e.target.value)}
                  className="sm:col-span-4 px-3 py-2 text-sm font-mono bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616] focus:outline-none focus:ring-2 focus:ring-[#1E4D3B]"
                />
                <input
                  type="text"
                  maxLength={120}
                  placeholder="Note (ex. Achat grains 250g)"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  className="sm:col-span-5 px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616] focus:outline-none focus:ring-2 focus:ring-[#1E4D3B]"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="sm:col-span-3 px-4 py-2 text-sm font-medium bg-[#161616] text-white rounded-md hover:bg-[#2E2E2B] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  Ajouter
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6">
              <p className="text-sm text-[#5C5C57]">
                Recherchez un code membre ci-dessus ou sélectionnez un client dans la
                liste ci-dessous pour ajouter un tampon ou valider un café offert.
              </p>
            </div>
          )}

          {/* Member Directory Table */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-xl text-[#161616]">Clients récents</h2>
              <input
                type="text"
                placeholder="Filtrer par nom ou code…"
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                className="px-3 py-1.5 text-sm bg-white border border-[#D4D4CE] rounded-md text-[#161616] focus:outline-none focus:ring-2 focus:ring-[#1E4D3B] sm:w-60"
              />
            </div>
            <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-x-auto">
              {loading ? (
                <div className="p-6 space-y-3">
                  <div className="h-6 bg-[#F0F0EC] rounded animate-pulse" />
                  <div className="h-6 bg-[#F0F0EC] rounded animate-pulse" />
                  <div className="h-6 bg-[#F0F0EC] rounded animate-pulse" />
                </div>
              ) : filteredMembers.length === 0 ? (
                <p className="p-6 text-sm text-[#5C5C57]">Aucun membre trouvé.</p>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E5E0] text-xs font-medium text-[#5C5C57]">
                      <th className="py-2.5 px-4">Client</th>
                      <th className="py-2.5 px-4">Code</th>
                      <th className="py-2.5 px-4 text-right">Tampons</th>
                      <th className="py-2.5 px-4 text-right">Points</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E0] text-sm">
                    {filteredMembers.map((m) => (
                      <tr key={m.userId} className="hover:bg-[#F8F8F6]">
                        <td className="py-2.5 px-4 font-medium text-[#161616]">
                          {m.displayName}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#5C5C57]">
                          {m.memberCode}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-[#161616]">
                          {m.stamps}/{config.stampsTarget}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-[#1E4D3B]">
                          {m.points}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCard(m)}
                            className="text-xs font-medium text-[#1E4D3B] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Sélectionner
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>

        {/* Pending Vouchers Queue */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-[#161616]">
              Bons à valider
            </h2>
            <span className="font-mono text-xs text-[#5C5C57] tabular-nums">
              {pendingVouchers.length} en attente
            </span>
          </div>

          {loading ? (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-3">
              <div className="h-14 bg-[#F0F0EC] rounded animate-pulse" />
              <div className="h-14 bg-[#F0F0EC] rounded animate-pulse" />
            </div>
          ) : pendingVouchers.length === 0 ? (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 text-sm text-[#5C5C57]">
              Aucun bon en attente de remise pour le moment.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingVouchers.map((v) => (
                <div
                  key={v.id}
                  className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-semibold text-[#1E4D3B]">
                        {v.voucherCode}
                      </p>
                      <h3 className="text-sm font-semibold text-[#161616] mt-0.5">
                        {v.rewardTitle}
                      </h3>
                      <p className="text-xs text-[#5C5C57] mt-1">
                        {v.displayName}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="font-mono">{v.memberCode}</span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        {formatDateFr(v.createdAt)}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#5C5C57] tabular-nums whitespace-nowrap">
                      {v.pointsCost} pts
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busyAction === `voucher-${v.id}`}
                      onClick={() => void handleVoucherAction(v, 'redeem')}
                      className="flex-1 py-2 px-3 bg-[#1E4D3B] text-white text-xs font-medium rounded-md hover:bg-[#163A2C] cursor-pointer disabled:opacity-60"
                    >
                      Valider et remettre
                    </button>
                    <button
                      type="button"
                      disabled={busyAction === `voucher-${v.id}`}
                      onClick={() => void handleVoucherAction(v, 'cancel')}
                      className="py-2 px-3 bg-white border border-[#D4D4CE] text-[#5C5C57] text-xs font-medium rounded-md hover:bg-[#F0F0EC] cursor-pointer disabled:opacity-60"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
