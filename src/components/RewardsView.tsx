import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  formatDateFr,
  MemberCard,
  REDEMPTION_STATUS_LABELS,
  Redemption,
  Reward,
  REWARD_CATEGORIES,
  RewardCategory,
} from '../lib/types';
import { SafeImage } from './SafeImage';

interface RewardsViewProps {
  card: MemberCard;
  rewards: Reward[];
  redemptions: Redemption[];
  onClaim: (reward: Reward) => Promise<void>;
  claimingId: string | null;
}

export function RewardsView({
  card,
  rewards,
  redemptions,
  onClaim,
  claimingId,
}: RewardsViewProps) {
  const [filter, setFilter] = useState<'all' | RewardCategory>('all');
  const [confirmReward, setConfirmReward] = useState<Reward | null>(null);

  const filteredRewards =
    filter === 'all' ? rewards : rewards.filter((r) => r.category === filter);

  const pendingVouchers = redemptions.filter((r) => r.status === 'pending');
  const pastVouchers = redemptions.filter((r) => r.status !== 'pending').slice(0, 6);

  const handleConfirmClaim = async () => {
    if (!confirmReward) return;
    const chosen = confirmReward;
    setConfirmReward(null);
    await onClaim(chosen);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-12">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5C5C57] mb-1.5">
            Catalogue fidélité
          </p>
          <h1 className="font-display text-3xl lg:text-4xl text-[#161616] tracking-tight">
            Récompenses & bons
          </h1>
        </div>
        <div className="text-left md:text-right">
          <p className="text-xs text-[#5C5C57]">Votre solde actuel</p>
          <p className="font-mono text-2xl font-semibold text-[#1E4D3B] tabular-nums">
            {card.points.toLocaleString('fr-FR')} pts
          </p>
        </div>
      </div>

      {/* Active QR Vouchers */}
      {pendingVouchers.length > 0 && (
        <section>
          <h2 className="font-display text-xl text-[#161616] mb-4">
            Vos bons actifs à présenter au comptoir
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pendingVouchers.map((v) => (
              <div
                key={v.id}
                className="bg-white border border-[#1E4D3B]/30 rounded-lg p-5 flex items-center gap-5"
              >
                <div className="p-2.5 bg-[#F8F8F6] rounded border border-[#E5E5E0] shrink-0">
                  <QRCodeSVG value={v.voucherCode} size={76} bgColor="#F8F8F6" fgColor="#161616" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#1E4D3B] font-medium mb-1">
                    {REDEMPTION_STATUS_LABELS[v.status]}
                  </p>
                  <p className="text-sm font-semibold text-[#161616] leading-snug">
                    {v.rewardTitle}
                  </p>
                  <p className="font-mono text-sm text-[#161616] mt-1.5 tabular-nums">
                    {v.voucherCode}
                  </p>
                  <p className="text-xs text-[#5C5C57] mt-0.5 tabular-nums">
                    {v.pointsCost} pts
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar + Rewards Catalog */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECECE7] rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === 'all'
                  ? 'bg-white text-[#161616] shadow-xs'
                  : 'text-[#5C5C57] hover:text-[#161616]'
              }`}
            >
              Tout ({rewards.length})
            </button>
            {REWARD_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === cat
                    ? 'bg-white text-[#161616] shadow-xs'
                    : 'text-[#5C5C57] hover:text-[#161616]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredRewards.length === 0 ? (
          <div className="bg-white border border-[#E5E5E0] rounded-lg p-10 text-center">
            <p className="text-sm text-[#5C5C57]">
              Aucune récompense active dans cette catégorie pour le moment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredRewards.map((reward) => {
              const affordable = card.points >= reward.pointsCost;
              const shortage = reward.pointsCost - card.points;
              const isBusy = claimingId === reward.id;
              return (
                <article
                  key={reward.id}
                  className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-[#ECECE7] overflow-hidden">
                    <SafeImage
                      src={reward.imageUrl}
                      alt={reward.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={reward.category}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                    <div>
                      <p className="text-xs text-[#5C5C57] mb-1.5">
                        {reward.category}
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span className="font-mono tabular-nums text-[#161616] font-medium">
                          {reward.pointsCost} pts
                        </span>
                      </p>
                      <h3 className="text-base font-semibold text-[#161616] mb-1.5">
                        {reward.title}
                      </h3>
                      <p className="text-sm text-[#5C5C57] leading-relaxed">
                        {reward.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!affordable || isBusy}
                      onClick={() => setConfirmReward(reward)}
                      className={`w-full py-2.5 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                        affordable
                          ? 'bg-[#1E4D3B] text-white hover:bg-[#163A2C] cursor-pointer'
                          : 'bg-[#F0F0EC] text-[#787872] cursor-not-allowed'
                      }`}
                    >
                      {isBusy
                        ? 'Génération…'
                        : affordable
                        ? 'Réclamer ce bon'
                        : `Il manque ${shortage} pts`}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Past vouchers table */}
      {pastVouchers.length > 0 && (
        <section className="pt-4">
          <h2 className="font-display text-xl text-[#161616] mb-4">
            Bons déjà traités
          </h2>
          <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E0] text-xs font-medium text-[#5C5C57]">
                  <th className="py-3 px-4">Récompense</th>
                  <th className="py-3 px-4">Code bon</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Points</th>
                  <th className="py-3 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0] text-sm">
                {pastVouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3 px-4 font-medium text-[#161616]">{v.rewardTitle}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#5C5C57]">{v.voucherCode}</td>
                    <td className="py-3 px-4 text-xs text-[#5C5C57]">
                      {REDEMPTION_STATUS_LABELS[v.status]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#161616]">
                      {v.pointsCost} pts
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-[#5C5C57] whitespace-nowrap">
                      {formatDateFr(v.updatedAt || v.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Confirmation modal */}
      {confirmReward && (
        <div
          className="fixed inset-0 z-50 bg-[#161616]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-modal-title"
        >
          <div className="bg-white border border-[#E5E5E0] rounded-xl max-w-md w-full p-6 sm:p-7">
            <h3 id="claim-modal-title" className="font-display text-2xl text-[#161616] mb-2">
              Confirmer l’échange
            </h3>
            <p className="text-sm text-[#5C5C57] leading-relaxed mb-6">
              Vous allez utiliser{' '}
              <span className="font-mono font-semibold text-[#161616] tabular-nums">
                {confirmReward.pointsCost} pts
              </span>{' '}
              pour obtenir un bon <strong className="text-[#161616]">{confirmReward.title}</strong>.
              Votre nouveau solde sera de{' '}
              <span className="font-mono font-semibold text-[#1E4D3B] tabular-nums">
                {card.points - confirmReward.pointsCost} pts
              </span>.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmReward(null)}
                className="px-4 py-2 text-sm font-medium text-[#161616] border border-[#D4D4CE] rounded-md hover:bg-[#F0F0EC] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmClaim}
                className="px-5 py-2 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] cursor-pointer"
              >
                Générer le bon QR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
