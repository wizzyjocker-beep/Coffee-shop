import { useState } from 'react';
import { Check, Coffee, Copy, Gift } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  formatMemberCode,
  MemberCard,
  Redemption,
  ShopConfig,
  TRANSACTION_LABELS,
  TransactionRecord,
} from '../lib/types';
import { formatDateFr } from '../lib/types';

interface LoyaltyCardHeroProps {
  card: MemberCard;
  config: ShopConfig;
  pendingRedemptions: Redemption[];
  recentTransactions: TransactionRecord[];
  onOpenRewards: () => void;
  onOpenHistory: () => void;
}

export function LoyaltyCardHero({
  card,
  config,
  pendingRedemptions,
  recentTransactions,
  onOpenRewards,
  onOpenHistory,
}: LoyaltyCardHeroProps) {
  const [copied, setCopied] = useState(false);

  const target = Math.max(1, config.stampsTarget);
  const currentStamps = Math.min(card.stamps, target);
  const remaining = Math.max(0, target - card.stamps);
  const freeDrinkReady = card.stamps >= target;

  const nextTier =
    card.tier === 'Classique'
      ? { label: 'Habitué', goal: 400 }
      : card.tier === 'Habitué'
      ? { label: 'Réserve', goal: 1000 }
      : null;

  const tierProgress = nextTier
    ? Math.min(100, Math.round((card.lifetimePoints / nextTier.goal) * 100))
    : 100;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(card.memberCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some browsers
    }
  };

  const stampSlots = Array.from({ length: target }, (_, i) => i < currentStamps);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-12">
      {/* Greeting row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5C5C57] mb-1.5">
            {config.shopName}
            <span aria-hidden="true" className="mx-2">·</span>
            {config.city}
            <span aria-hidden="true" className="mx-2">·</span>
            Statut {card.tier}
          </p>
          <h1 className="font-display text-3xl lg:text-4xl text-[#161616] tracking-tight">
            Bonjour, {card.displayName.split(' ')[0]}
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenRewards}
          className="self-start sm:self-auto px-5 py-2.5 bg-[#1E4D3B] text-white text-sm font-medium rounded-md hover:bg-[#163A2C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Échanger mes points
        </button>
      </div>

      {/* Main Focal Anchor: Digital Loyalty Stamp Card + QR Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Stamp Card (Dark Espresso Forest Surface) */}
        <div className="lg:col-span-8 bg-[#152920] text-[#F8F8F6] rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
            <div>
              <p className="text-xs tracking-wide text-[#C9D4CE] mb-1">
                Carte de fidélité digitale
              </p>
              <p className="font-display text-2xl font-semibold tracking-tight text-white">
                {config.shopName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#C9D4CE] mb-0.5">Solde disponible</p>
              <p className="font-mono text-2xl font-medium tabular-nums text-white">
                {card.points.toLocaleString('fr-FR')} pts
              </p>
            </div>
          </div>

          {/* Stamp Grid */}
          <div className="mb-8">
            <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 gap-3">
              {stampSlots.map((filled, idx) => {
                const isLast = idx === target - 1;
                return (
                  <div
                    key={idx}
                    className={`aspect-square rounded-lg border flex flex-col items-center justify-center transition-transform ${
                      filled
                        ? 'bg-[#F8F8F6] border-[#F8F8F6] text-[#152920] animate-stamp-pop'
                        : isLast
                        ? 'border-[#A47E3B]/80 border-dashed text-[#E5C98E]'
                        : 'border-white/20 text-white/35'
                    }`}
                  >
                    {filled ? (
                      <Coffee className="w-5 h-5 stroke-[2]" />
                    ) : isLast ? (
                      <Gift className="w-5 h-5 stroke-[1.6]" />
                    ) : (
                      <span className="font-mono text-xs tabular-nums">{idx + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card Footer Status */}
          <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
            <div>
              {freeDrinkReady ? (
                <p className="text-sm font-medium text-[#E5C98E]">
                  Félicitations — votre café offert est prêt à être réclamé au comptoir.
                </p>
              ) : (
                <p className="text-sm text-[#D6DFDA]">
                  Plus que{' '}
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {remaining}
                  </span>{' '}
                  {remaining > 1 ? 'tampons' : 'tampon'} pour votre prochain café offert.
                </p>
              )}
            </div>
            <div className="font-mono text-xs text-[#C9D4CE] tabular-nums">
              {card.stamps} / {target} tampons
            </div>
          </div>
        </div>

        {/* Scannable QR Code Panel */}
        <div className="lg:col-span-4 bg-white border border-[#E5E5E0] rounded-xl p-6 sm:p-8 flex flex-col items-center justify-between text-center">
          <div className="w-full">
            <p className="text-xs font-medium text-[#5C5C57] mb-1">
              À présenter au barista
            </p>
            <p className="text-sm text-[#161616] font-medium">
              Code membre personnel
            </p>
          </div>

          <div className="my-6 p-4 bg-[#F8F8F6] rounded-lg border border-[#ECECE7]">
            <QRCodeSVG
              value={card.memberCode}
              size={144}
              bgColor="#F8F8F6"
              fgColor="#161616"
              level="M"
            />
          </div>

          <div className="w-full">
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono text-lg font-semibold tracking-wider text-[#161616] tabular-nums">
                {formatMemberCode(card.memberCode)}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copier le code membre"
                className="p-1.5 text-[#5C5C57] hover:text-[#161616] hover:bg-[#F0F0EC] rounded-md transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#1E4D3B]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-[#5C5C57] mt-1">
              {copied ? 'Code copié' : 'Dictez ou scannez ce code en caisse'}
            </p>
          </div>
        </div>
      </section>

      {/* Metrics Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-8 py-6 border-y border-[#E5E5E0]">
        <div>
          <p className="text-xs text-[#5C5C57] mb-1">Tampons cumulés</p>
          <p className="font-mono text-2xl font-medium text-[#161616] tabular-nums">
            {card.lifetimeStamps}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5C5C57] mb-1">Points cumulés</p>
          <p className="font-mono text-2xl font-medium text-[#161616] tabular-nums">
            {card.lifetimePoints.toLocaleString('fr-FR')}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5C5C57] mb-1">Récompenses reçues</p>
          <p className="font-mono text-2xl font-medium text-[#161616] tabular-nums">
            {card.rewardsClaimed}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5C5C57] mb-1">
            {nextTier ? `Vers le statut ${nextTier.label}` : 'Statut maximal'}
          </p>
          <div className="flex items-center gap-3 mt-1.5">
            <div className="flex-1 h-2 bg-[#E5E5E0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1E4D3B] rounded-full transition-all duration-300"
                style={{ width: `${tierProgress}%` }}
              />
            </div>
            <span className="font-mono text-xs text-[#161616] tabular-nums">
              {tierProgress}%
            </span>
          </div>
        </div>
      </section>

      {/* Pending Vouchers & Recent Activity Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Pending Vouchers */}
        <div className="lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl text-[#161616]">Bons en attente</h2>
            <button
              type="button"
              onClick={onOpenRewards}
              className="text-xs font-medium text-[#1E4D3B] hover:underline cursor-pointer"
            >
              Gérer
            </button>
          </div>
          {pendingRedemptions.length === 0 ? (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6">
              <p className="text-sm text-[#5C5C57] leading-relaxed mb-4">
                Aucun bon actif pour le moment. Échangez vos points pour obtenir un bon QR
                à présenter au comptoir.
              </p>
              <button
                type="button"
                onClick={onOpenRewards}
                className="text-sm font-medium text-[#1E4D3B] hover:underline cursor-pointer"
              >
                Découvrir les récompenses
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingRedemptions.slice(0, 3).map((v) => (
                <div
                  key={v.id}
                  className="bg-white border border-[#E5E5E0] rounded-lg p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#161616] truncate">
                      {v.rewardTitle}
                    </p>
                    <p className="text-xs text-[#5C5C57] mt-0.5 font-mono tabular-nums">
                      {v.voucherCode}
                      <span aria-hidden="true" className="mx-1.5 font-sans">·</span>
                      {v.pointsCost} pts
                    </p>
                  </div>
                  <div className="p-1.5 bg-[#F8F8F6] rounded border border-[#ECECE7] shrink-0">
                    <QRCodeSVG value={v.voucherCode} size={44} bgColor="#F8F8F6" fgColor="#161616" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl text-[#161616]">Activité récente</h2>
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-xs font-medium text-[#1E4D3B] hover:underline cursor-pointer"
            >
              Tout voir
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 text-sm text-[#5C5C57]">
              Vos prochains tampons et échanges de points apparaîtront ici.
            </div>
          ) : (
            <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-[#E5E5E0] text-sm">
                  {recentTransactions.slice(0, 5).map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#F8F8F6]/60 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#161616]">
                          {TRANSACTION_LABELS[tx.type]}
                        </p>
                        <p className="text-xs text-[#5C5C57] mt-0.5">{tx.note}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {tx.stampsDelta !== 0 && (
                          <span className={tx.stampsDelta > 0 ? 'text-[#1E4D3B]' : 'text-[#5C5C57]'}>
                            {tx.stampsDelta > 0 ? `+${tx.stampsDelta}` : tx.stampsDelta} tamp.
                          </span>
                        )}
                        {tx.stampsDelta !== 0 && tx.pointsDelta !== 0 && (
                          <span className="mx-1.5 text-[#C4C4BC]">/</span>
                        )}
                        {tx.pointsDelta !== 0 && (
                          <span className={tx.pointsDelta > 0 ? 'text-[#1E4D3B]' : 'text-[#B45309]'}>
                            {tx.pointsDelta > 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                          </span>
                        )}
                        <p className="text-[#787872] mt-0.5 font-sans">
                          {formatDateFr(tx.createdAt)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
