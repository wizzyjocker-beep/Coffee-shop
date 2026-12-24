import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  claimReward,
  ensureMemberAccount,
  loadMyRedemptions,
  loadMyTransactions,
  loadPrivateProfile,
  loadRewards,
  loadShopConfig,
  loadUserRole,
  updateMemberProfile,
} from './lib/loyaltyService';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  DEFAULT_SHOP_CONFIG,
  MemberCard,
  PrivateProfile,
  Redemption,
  Reward,
  ShopConfig,
  StaffRole,
  TransactionRecord,
} from './lib/types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppView, Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { LoyaltyCardHero } from './components/LoyaltyCardHero';
import { RewardsView } from './components/RewardsView';
import { HistoryView } from './components/HistoryView';
import { BaristaView } from './components/BaristaView';
import { AdminView } from './components/AdminView';

interface ToastState {
  message: string;
  kind: 'success' | 'error';
}

function LoyaltyApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [config, setConfig] = useState<ShopConfig>(DEFAULT_SHOP_CONFIG);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [card, setCard] = useState<MemberCard | null>(null);
  const [profile, setProfile] = useState<PrivateProfile | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);

  const [dataLoading, setDataLoading] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [toast, setToast] = useState<ToastState | null>(null);

  const isBootstrapAdmin =
    Boolean(user?.emailVerified) && user?.email === BOOTSTRAP_ADMIN_EMAIL;
  const isAdmin = isBootstrapAdmin || role === 'admin';
  const isStaff = isAdmin || role === 'barista';

  const notify = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Public initial load (shopConfig + active rewards)
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [cfg, publicRewards] = await Promise.all([
          loadShopConfig(),
          loadRewards(false),
        ]);
        if (!active) return;
        setConfig(cfg);
        setRewards(publicRewards);
      } catch {
        // Keep default config if Firestore isn't populated yet
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCard(null);
        setProfile(null);
        setRole(null);
        setRedemptions([]);
        setTransactions([]);
        setActiveView('home');
      }
    });
    return unsub;
  }, []);

  // Load authenticated user workspace
  const loadMemberWorkspace = useCallback(
    async (currentUser: User, currentConfig: ShopConfig) => {
      setDataLoading(true);
      try {
        const [userRole, memberCard] = await Promise.all([
          loadUserRole(currentUser.uid),
          ensureMemberAccount(currentUser, currentConfig),
        ]);
        const userIsAdmin =
          (Boolean(currentUser.emailVerified) &&
            currentUser.email === BOOTSTRAP_ADMIN_EMAIL) ||
          userRole === 'admin';
        const userIsStaff = userIsAdmin || userRole === 'barista';

        const [priv, allRewards, myRedemptions, myTx] = await Promise.all([
          loadPrivateProfile(currentUser.uid),
          loadRewards(userIsStaff),
          loadMyRedemptions(currentUser.uid),
          loadMyTransactions(currentUser.uid),
        ]);

        setRole(userRole);
        setCard(memberCard);
        setProfile(priv);
        setRewards(allRewards);
        setRedemptions(myRedemptions);
        setTransactions(myTx);
        setActiveView((prev) => (prev === 'home' ? 'card' : prev));
      } catch {
        notify('Impossible de charger votre carte membre. Réessayez.', 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (!authReady || !user) return;
    void loadMemberWorkspace(user, config);
  }, [authReady, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      notify('Connexion interrompue. Veuillez réessayer.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      notify('À bientôt au comptoir.', 'success');
    } finally {
      setAuthBusy(false);
    }
  };

  const refreshRewards = useCallback(async () => {
    try {
      const updated = await loadRewards(isStaff);
      setRewards(updated);
    } catch {
      notify('Impossible d’actualiser le catalogue.', 'error');
    }
  }, [isStaff, notify]);

  const handleClaimReward = async (reward: Reward) => {
    if (!card || !user) return;
    setClaimingId(reward.id);
    try {
      const voucher = await claimReward(card, reward);
      const [refreshedRedemptions, refreshedTx] = await Promise.all([
        loadMyRedemptions(user.uid),
        loadMyTransactions(user.uid),
      ]);
      setCard({
        ...card,
        points: card.points - reward.pointsCost,
        rewardsClaimed: card.rewardsClaimed + 1,
      });
      setRedemptions(refreshedRedemptions);
      setTransactions(refreshedTx);
      notify(`Bon ${voucher.voucherCode} prêt à présenter au barista.`, 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Échange impossible pour le moment.',
        'error'
      );
    } finally {
      setClaimingId(null);
    }
  };

  const handleSaveProfile = async (displayName: string, phone: string) => {
    if (!user || !card) return;
    const email = profile?.email || user.email || '';
    try {
      await updateMemberProfile(user.uid, displayName, email, phone);
      setCard({ ...card, displayName: displayName.trim().slice(0, 80) });
      setProfile((prev) =>
        prev
          ? { ...prev, phone: phone.trim().slice(0, 32) }
          : {
              userId: user.uid,
              email,
              phone: phone.trim().slice(0, 32),
              createdAt: null,
              updatedAt: null,
            }
      );
      notify('Profil enregistré.', 'success');
    } catch {
      notify('Impossible de sauvegarder vos informations.', 'error');
    }
  };

  const handleNavigate = (view: AppView) => {
    if (view === 'barista' && !isStaff) return;
    if (view === 'admin' && !isAdmin) return;
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeRewardsOnly = rewards.filter((r) => r.active);
  const pendingRedemptions = redemptions.filter((r) => r.status === 'pending');

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#161616]">
      <Header
        shopName={config.shopName}
        isSignedIn={Boolean(user)}
        isStaff={isStaff}
        isAdmin={isAdmin}
        activeView={activeView}
        onNavigate={handleNavigate}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        authBusy={authBusy}
      />

      <div className="flex-1">
        {!authReady || (user && dataLoading && !card) ? (
          <div className="max-w-[1200px] mx-auto px-6 py-16 space-y-6">
            <div className="h-10 w-64 bg-[#ECECE7] rounded-md animate-pulse" />
            <div className="h-64 w-full bg-[#ECECE7] rounded-xl animate-pulse" />
          </div>
        ) : !user || !card ? (
          <LandingView
            config={config}
            rewards={activeRewardsOnly}
            onSignIn={() => void handleSignIn()}
            authBusy={authBusy}
          />
        ) : activeView === 'rewards' ? (
          <RewardsView
            card={card}
            rewards={activeRewardsOnly}
            redemptions={redemptions}
            onClaim={handleClaimReward}
            claimingId={claimingId}
          />
        ) : activeView === 'history' ? (
          <HistoryView
            card={card}
            profile={profile}
            transactions={transactions}
            onSaveProfile={handleSaveProfile}
          />
        ) : activeView === 'barista' && isStaff ? (
          <BaristaView
            config={config}
            staffId={user.uid}
            staffName={card.displayName}
            onNotify={notify}
          />
        ) : activeView === 'admin' && isAdmin ? (
          <AdminView
            config={config}
            rewards={rewards}
            adminUid={user.uid}
            onConfigSaved={(next) => setConfig(next)}
            onRewardsChanged={refreshRewards}
            onNotify={notify}
          />
        ) : (
          <LoyaltyCardHero
            card={card}
            config={config}
            pendingRedemptions={pendingRedemptions}
            recentTransactions={transactions}
            onOpenRewards={() => handleNavigate('rewards')}
            onOpenHistory={() => handleNavigate('history')}
          />
        )}
      </div>

      <footer className="border-t border-[#E5E5E0] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C5C57]">
          <p>
            {config.shopName}
            <span aria-hidden="true" className="mx-2">·</span>
            {config.city}
            {config.address ? (
              <>
                <span aria-hidden="true" className="mx-2">·</span>
                {config.address}
              </>
            ) : null}
          </p>
          <p>Programme de fidélité membre</p>
        </div>
      </footer>

      {/* Notification toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#161616] text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 text-sm"
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#7EE0B5] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#FBBF24] shrink-0" />
          )}
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Fermer"
            className="p-0.5 text-white/60 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LoyaltyApp />
    </ErrorBoundary>
  );
}
