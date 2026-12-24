import { ArrowRight } from 'lucide-react';
import { ASSET_IMAGES, Reward, ShopConfig, STARTER_REWARDS } from '../lib/types';
import { SafeImage } from './SafeImage';

interface LandingViewProps {
  config: ShopConfig;
  rewards: Reward[];
  onSignIn: () => void;
  authBusy: boolean;
}

export function LandingView({ config, rewards, onSignIn, authBusy }: LandingViewProps) {
  const previewRewards = (rewards.length > 0 ? rewards : STARTER_REWARDS.map((r) => ({
    ...r,
    active: true,
    createdAt: null,
    updatedAt: null,
  }))).slice(0, 3);

  const scrollToHow = () => {
    const el = document.querySelector('#fonctionnement');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="w-full">
      {/* Split Hero Section */}
      <section id="programme" className="max-w-[1200px] mx-auto px-6 pt-12 pb-12 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#5C5C57] mb-5">
              {config.city}
              <span aria-hidden="true" className="mx-2">·</span>
              Programme de fidélité
            </p>
            <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.85rem)] leading-[1.06] tracking-[-0.02em] text-[#161616] text-balance mb-6">
              Chaque espresso compte vers votre prochain café offert.
            </h1>
            <p className="text-base text-[#5C5C57] leading-relaxed max-w-[52ch] mb-8">
              Oubliez la carte en carton égarée au fond du portefeuille. Cumulez vos tampons
              et vos points avec votre QR code personnel, suivez vos récompenses et profitez
              de vos pauses chez {config.shopName}.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#1E4D3B] text-white text-sm font-medium rounded-md hover:bg-[#163A2C] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E4D3B] disabled:opacity-60"
              >
                {authBusy ? 'Création en cours…' : 'Créer ma carte membre'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={scrollToHow}
                className="text-sm font-medium text-[#161616] border-b border-[#161616]/30 hover:border-[#161616] pb-0.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Comment ça marche
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="w-full h-full min-h-[320px] lg:min-h-[440px] rounded-lg overflow-hidden bg-[#ECECE7]">
              <SafeImage
                src={ASSET_IMAGES.hero}
                alt={`Comptoir café de spécialité chez ${config.shopName}`}
                className="w-full h-full object-cover"
                fallbackLabel={config.shopName}
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column KPI strip below hero split */}
        <div className="mt-12 lg:mt-16 pt-8 border-t border-[#E5E5E0] grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-medium text-[#161616] tabular-nums">
              {config.stampsTarget} tampons
            </p>
            <p className="text-sm text-[#5C5C57] mt-1">Pour débloquer 1 café offert</p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-medium text-[#161616] tabular-nums">
              +{config.welcomeBonusPoints} pts
            </p>
            <p className="text-sm text-[#5C5C57] mt-1">Offerts dès votre inscription</p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-medium text-[#161616] tabular-nums">
              +{config.pointsPerStamp} pts
            </p>
            <p className="text-sm text-[#5C5C57] mt-1">Gagnés à chaque tampon validé</p>
          </div>
          <div>
            <p className="font-mono text-2xl lg:text-3xl font-medium text-[#161616] tabular-nums">
              3 niveaux
            </p>
            <p className="text-sm text-[#5C5C57] mt-1">Classique · Habitué · Réserve</p>
          </div>
        </div>
      </section>

      {/* Featured Rewards Preview */}
      <section id="recompenses" className="border-t border-[#E5E5E0] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#5C5C57] mb-2">Catalogue fidélité</p>
              <h2 className="font-display text-3xl text-[#161616] tracking-tight text-balance">
                Des récompenses préparées à la commande
              </h2>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="text-sm font-medium text-[#1E4D3B] hover:underline self-start md:self-auto cursor-pointer whitespace-nowrap shrink-0"
            >
              Voir tout le catalogue
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {previewRewards.map((item) => (
              <article key={item.id} className="group flex flex-col">
                <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#ECECE7] mb-4">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    fallbackLabel={item.category}
                  />
                </div>
                <p className="text-xs text-[#5C5C57] mb-1">
                  {item.category}
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span className="font-mono tabular-nums text-[#1E4D3B] font-medium">
                    {item.pointsCost} pts
                  </span>
                </p>
                <h3 className="text-base font-semibold text-[#161616] mb-1.5">{item.title}</h3>
                <p className="text-sm text-[#5C5C57] leading-relaxed">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — 3 editorial steps */}
      <section id="fonctionnement" className="border-t border-[#E5E5E0] bg-[#F8F8F6]">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
          <div className="max-w-xl mb-12">
            <p className="text-xs font-medium text-[#5C5C57] mb-2">Simple au comptoir</p>
            <h2 className="font-display text-3xl text-[#161616] tracking-tight text-balance">
              Trois gestes pour ne plus jamais manquer un café offert
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-[#E5E5E0] pt-10">
            <div>
              <p className="font-mono text-sm text-[#1E4D3B] font-medium mb-3">01.</p>
              <h3 className="text-lg font-semibold text-[#161616] mb-2">
                Activez votre carte
              </h3>
              <p className="text-sm text-[#5C5C57] leading-relaxed">
                Connectez-vous en un clic avec votre compte Google. Votre code membre unique
                et votre bonus de {config.welcomeBonusPoints} points sont prêts immédiatement.
              </p>
            </div>
            <div>
              <p className="font-mono text-sm text-[#1E4D3B] font-medium mb-3">02.</p>
              <h3 className="text-lg font-semibold text-[#161616] mb-2">
                Présentez votre QR code
              </h3>
              <p className="text-sm text-[#5C5C57] leading-relaxed">
                À chaque commande, le barista valide votre code membre. Vos tampons et vos
                points se mettent à jour instantanément sur votre écran.
              </p>
            </div>
            <div>
              <p className="font-mono text-sm text-[#1E4D3B] font-medium mb-3">03.</p>
              <h3 className="text-lg font-semibold text-[#161616] mb-2">
                Dégustez vos récompenses
              </h3>
              <p className="text-sm text-[#5C5C57] leading-relaxed">
                Dès {config.stampsTarget} tampons réunis, votre boisson est offerte. Échangez
                aussi vos points contre des viennoiseries, cafés filtre ou paquets de grains.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tiers Section */}
      <section id="niveaux" className="border-t border-[#E5E5E0] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#5C5C57] mb-2">Progression membre</p>
              <h2 className="font-display text-3xl text-[#161616] tracking-tight">
                Trois paliers selon votre fidélité
              </h2>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E0] text-xs font-medium text-[#5C5C57]">
                  <th className="py-3 pr-6">Statut</th>
                  <th className="py-3 pr-6">Seuil cumulé</th>
                  <th className="py-3 pr-6">Avantage principal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0] text-sm">
                <tr>
                  <td className="py-4 pr-6 font-semibold text-[#161616]">Classique</td>
                  <td className="py-4 pr-6 font-mono tabular-nums text-[#5C5C57]">0 – 399 pts</td>
                  <td className="py-4 pr-6 text-[#5C5C57]">
                    Carte à tampons digitale et accès à tout le catalogue récompenses.
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-6 font-semibold text-[#1E4D3B]">Habitué</td>
                  <td className="py-4 pr-6 font-mono tabular-nums text-[#5C5C57]">400 – 999 pts</td>
                  <td className="py-4 pr-6 text-[#5C5C57]">
                    Avant-premières sur les nouvelles origines torréfiées chaque saison.
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-6 font-semibold text-[#A47E3B]">Réserve</td>
                  <td className="py-4 pr-6 font-mono tabular-nums text-[#5C5C57]">1 000+ pts</td>
                  <td className="py-4 pr-6 text-[#5C5C57]">
                    Invitations aux dégustations cupping privées au comptoir {config.shopName}.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
