import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  assignRole,
  deleteReward,
  loadAllRedemptions,
  loadRecentMembers,
  loadRecentTransactions,
  loadRoles,
  removeRole,
  saveReward,
  saveShopConfig,
  seedStarterCatalog,
} from '../lib/loyaltyService';
import {
  formatDateFr,
  MemberCard,
  Redemption,
  Reward,
  REWARD_CATEGORIES,
  REWARD_IMAGE_PRESETS,
  RewardCategory,
  RoleAssignment,
  ShopConfig,
  StaffRole,
  TRANSACTION_LABELS,
  TransactionRecord,
} from '../lib/types';

interface AdminViewProps {
  config: ShopConfig;
  rewards: Reward[];
  adminUid: string;
  onConfigSaved: (config: ShopConfig) => void;
  onRewardsChanged: () => Promise<void>;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

type AdminTab = 'overview' | 'catalog' | 'team' | 'settings';

export function AdminView({
  config,
  rewards,
  adminUid,
  onConfigSaved,
  onRewardsChanged,
  onNotify,
}: AdminViewProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [members, setMembers] = useState<MemberCard[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [roles, setRoles] = useState<RoleAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  // Settings form
  const [shopForm, setShopForm] = useState<ShopConfig>(config);
  const [savingSettings, setSavingSettings] = useState(false);

  // Reward editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showRewardForm, setShowRewardForm] = useState(false);
  const [rTitle, setRTitle] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rCost, setRCost] = useState(150);
  const [rCat, setRCat] = useState<RewardCategory>('Boisson');
  const [rImage, setRImage] = useState<string>(REWARD_IMAGE_PRESETS[0].url);
  const [rActive, setRActive] = useState(true);
  const [rSort, setRSort] = useState(1);
  const [savingReward, setSavingReward] = useState(false);

  // Team role form
  const [roleUid, setRoleUid] = useState('');
  const [roleName, setRoleName] = useState('');
  const [roleKind, setRoleKind] = useState<StaffRole>('barista');
  const [savingRole, setSavingRole] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setShopForm(config);
  }, [config]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [m, red, tx, r] = await Promise.all([
        loadRecentMembers(50),
        loadAllRedemptions(40),
        loadRecentTransactions(50),
        loadRoles(),
      ]);
      setMembers(m);
      setRedemptions(red);
      setTransactions(tx);
      setRoles(r);
    } catch {
      onNotify('Erreur lors du chargement des statistiques.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const totalStamps = members.reduce((sum, m) => sum + m.lifetimeStamps, 0);
  const totalRewardsDelivered = members.reduce((sum, m) => sum + m.rewardsClaimed, 0);
  const pendingCount = redemptions.filter((r) => r.status === 'pending').length;

  const openNewReward = () => {
    setEditingId(null);
    setRTitle('');
    setRDesc('');
    setRCost(150);
    setRCat('Boisson');
    setRImage(REWARD_IMAGE_PRESETS[0].url);
    setRActive(true);
    setRSort(rewards.length + 1);
    setShowRewardForm(true);
  };

  const openEditReward = (r: Reward) => {
    setEditingId(r.id);
    setRTitle(r.title);
    setRDesc(r.description);
    setRCost(r.pointsCost);
    setRCat(r.category);
    setRImage(r.imageUrl || '');
    setRActive(r.active);
    setRSort(r.sortOrder);
    setShowRewardForm(true);
  };

  const handleSaveReward = async (e: FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim() || !rDesc.trim()) return;
    setSavingReward(true);
    try {
      await saveReward(editingId, {
        title: rTitle,
        description: rDesc,
        pointsCost: rCost,
        category: rCat,
        imageUrl: rImage || undefined,
        active: rActive,
        sortOrder: rSort,
      });
      await onRewardsChanged();
      setShowRewardForm(false);
      onNotify(editingId ? 'Récompense mise à jour.' : 'Récompense ajoutée.', 'success');
    } catch {
      onNotify('Impossible d’enregistrer cette récompense.', 'error');
    } finally {
      setSavingReward(false);
    }
  };

  const handleDeleteReward = async (id: string, title: string) => {
    try {
      await deleteReward(id);
      await onRewardsChanged();
      onNotify(`Récompense « ${title} » supprimée.`, 'success');
    } catch {
      onNotify('Erreur lors de la suppression.', 'error');
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedStarterCatalog();
      await onRewardsChanged();
      onNotify('Catalogue de démonstration initialisé (6 récompenses).', 'success');
    } catch {
      onNotify('Impossible d’initialiser le catalogue.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveShopConfig(shopForm);
      onConfigSaved(shopForm);
      onNotify('Paramètres du programme enregistrés.', 'success');
    } catch {
      onNotify('Impossible d’enregistrer les paramètres.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!roleUid.trim()) return;
    setSavingRole(true);
    try {
      await assignRole({
        targetUserId: roleUid,
        role: roleKind,
        displayName: roleName || 'Équipe Kawa',
        adminUserId: adminUid,
      });
      setRoleUid('');
      setRoleName('');
      const updated = await loadRoles();
      setRoles(updated);
      onNotify('Rôle équipe attribué.', 'success');
    } catch {
      onNotify('Erreur lors de l’attribution du rôle.', 'error');
    } finally {
      setSavingRole(false);
    }
  };

  const handleRemoveRole = async (uid: string) => {
    try {
      await removeRole(uid);
      setRoles((prev) => prev.filter((r) => r.userId !== uid));
      onNotify('Accès équipe révoqué.', 'success');
    } catch {
      onNotify('Impossible de retirer ce rôle.', 'error');
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5C5C57] mb-1.5">Administration</p>
          <h1 className="font-display text-3xl lg:text-4xl text-[#161616] tracking-tight">
            Gestion {config.shopName}
          </h1>
        </div>

        {/* Segmented tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECECE7] rounded-lg self-start md:self-auto">
          {(
            [
              { id: 'overview', label: 'Vue globale' },
              { id: 'catalog', label: 'Récompenses' },
              { id: 'team', label: 'Équipe' },
              { id: 'settings', label: 'Règles' },
            ] as { id: AdminTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-white text-[#161616] shadow-xs'
                  : 'text-[#5C5C57] hover:text-[#161616]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-10">
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-8 py-6 border-b border-[#E5E5E0]">
            <div>
              <p className="text-xs text-[#5C5C57] mb-1">Membres inscrits</p>
              <p className="font-mono text-3xl font-medium text-[#161616] tabular-nums">
                {loading ? '—' : members.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C5C57] mb-1">Tampons distribués</p>
              <p className="font-mono text-3xl font-medium text-[#161616] tabular-nums">
                {loading ? '—' : totalStamps}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C5C57] mb-1">Bons en attente</p>
              <p className="font-mono text-3xl font-medium text-[#1E4D3B] tabular-nums">
                {loading ? '—' : pendingCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C5C57] mb-1">Récompenses réclamées</p>
              <p className="font-mono text-3xl font-medium text-[#161616] tabular-nums">
                {loading ? '—' : totalRewardsDelivered}
              </p>
            </div>
          </section>

          {rewards.length === 0 && (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold text-[#161616]">Catalogue vide</h2>
                <p className="text-sm text-[#5C5C57] mt-1">
                  Chargez les 6 récompenses prêtes à l’emploi avec leurs photographies
                  éditoriales pour démarrer immédiatement.
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedCatalog()}
                className="px-5 py-2.5 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {seeding ? 'Initialisation…' : 'Charger le catalogue'}
              </button>
            </div>
          )}

          <section>
            <h2 className="font-display text-xl text-[#161616] mb-4">
              Derniers mouvements fidélité
            </h2>
            <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-x-auto">
              {transactions.length === 0 ? (
                <p className="p-6 text-sm text-[#5C5C57]">Aucune transaction pour l’instant.</p>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E5E0] text-xs font-medium text-[#5C5C57]">
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-4">Opération</th>
                      <th className="py-3 px-4 text-right">Tampons</th>
                      <th className="py-3 px-4 text-right">Points</th>
                      <th className="py-3 px-4 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E0] text-sm">
                    {transactions.slice(0, 20).map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#161616]">{tx.displayName}</p>
                          <p className="font-mono text-xs text-[#787872]">{tx.memberCode}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-[#161616]">{TRANSACTION_LABELS[tx.type]}</p>
                          <p className="text-xs text-[#5C5C57]">{tx.note}</p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          {tx.stampsDelta === 0
                            ? '—'
                            : tx.stampsDelta > 0
                            ? `+${tx.stampsDelta}`
                            : tx.stampsDelta}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono text-xs tabular-nums ${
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
              )}
            </div>
          </section>
        </div>
      )}

      {/* Catalog Tab */}
      {tab === 'catalog' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#5C5C57]">
              {rewards.length} récompense{rewards.length > 1 ? 's' : ''} configurée{rewards.length > 1 ? 's' : ''}.
            </p>
            <div className="flex items-center gap-3">
              {rewards.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedCatalog()}
                  className="px-4 py-2 text-sm font-medium border border-[#D4D4CE] bg-white text-[#161616] rounded-md hover:bg-[#F0F0EC] cursor-pointer disabled:opacity-60"
                >
                  {seeding ? 'Initialisation…' : 'Charger le catalogue initial'}
                </button>
              )}
              <button
                type="button"
                onClick={openNewReward}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nouvelle récompense
              </button>
            </div>
          </div>

          {showRewardForm && (
            <form
              onSubmit={handleSaveReward}
              className="bg-white border border-[#1E4D3B]/40 rounded-lg p-6 space-y-4"
            >
              <h2 className="font-display text-xl text-[#161616]">
                {editingId ? 'Modifier la récompense' : 'Ajouter une récompense'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C5C57] mb-1">Titre</label>
                  <input
                    type="text"
                    maxLength={80}
                    required
                    value={rTitle}
                    onChange={(e) => setRTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                      Coût (points)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={50000}
                      required
                      value={rCost}
                      onChange={(e) => setRCost(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                      Catégorie
                    </label>
                    <select
                      value={rCat}
                      onChange={(e) => setRCat(e.target.value as RewardCategory)}
                      className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
                    >
                      {REWARD_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    maxLength={240}
                    required
                    value={rDesc}
                    onChange={(e) => setRDesc(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                    Visuel du catalogue
                  </label>
                  <select
                    value={rImage}
                    onChange={(e) => setRImage(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
                  >
                    <option value="">Sans photo (visuel minimaliste)</option>
                    {REWARD_IMAGE_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-6">
                  <div className="w-24">
                    <label className="block text-xs font-medium text-[#5C5C57] mb-1">Ordre</label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={rSort}
                      onChange={(e) => setRSort(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm text-[#161616] pb-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rActive}
                      onChange={(e) => setRActive(e.target.checked)}
                      className="accent-[#1E4D3B]"
                    />
                    Visible aux clients
                  </label>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRewardForm(false)}
                  className="px-4 py-2 text-sm font-medium border border-[#D4D4CE] rounded-md text-[#161616] hover:bg-[#F0F0EC] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingReward}
                  className="px-5 py-2 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] cursor-pointer disabled:opacity-60"
                >
                  {savingReward ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E5E0] text-xs font-medium text-[#5C5C57]">
                  <th className="py-3 px-4">Récompense</th>
                  <th className="py-3 px-4">Catégorie</th>
                  <th className="py-3 px-4 text-right">Points</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0] text-sm">
                {rewards.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-medium text-[#161616]">{r.title}</td>
                    <td className="py-3 px-4 text-[#5C5C57]">{r.category}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {r.pointsCost} pts
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C5C57]">
                      {r.active ? 'Active' : 'Masquée'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditReward(r)}
                        aria-label={`Modifier ${r.title}`}
                        className="p-1.5 text-[#5C5C57] hover:text-[#161616] cursor-pointer mr-1"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteReward(r.id, r.title)}
                        aria-label={`Supprimer ${r.title}`}
                        className="p-1.5 text-[#5C5C57] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Team Tab */}
      {tab === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddRole}
            className="lg:col-span-5 bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
          >
            <h2 className="font-display text-xl text-[#161616]">Ajouter un barista</h2>
            <p className="text-xs text-[#5C5C57] leading-relaxed">
              Sélectionnez un compte inscrit ci-dessous ou saisissez son identifiant pour lui
              donner accès au comptoir.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                Choisir un membre inscrit
              </label>
              <select
                value={roleUid}
                onChange={(e) => {
                  const found = members.find((m) => m.userId === e.target.value);
                  setRoleUid(e.target.value);
                  if (found) setRoleName(found.displayName);
                }}
                className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              >
                <option value="">— Sélectionner —</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.displayName} ({m.memberCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">Nom</label>
              <input
                type="text"
                maxLength={80}
                required
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">Rôle</label>
              <select
                value={roleKind}
                onChange={(e) => setRoleKind(e.target.value as StaffRole)}
                className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              >
                <option value="barista">Barista (comptoir & validation)</option>
                <option value="admin">Admin (gestion complète)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={savingRole || !roleUid}
              className="w-full py-2.5 px-4 bg-[#1E4D3B] text-white text-sm font-medium rounded-md hover:bg-[#163A2C] cursor-pointer disabled:opacity-60"
            >
              {savingRole ? 'Attribution…' : 'Attribuer le rôle'}
            </button>
          </form>

          <section className="lg:col-span-7 bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E5E0]">
              <h2 className="font-display text-xl text-[#161616]">Équipe active</h2>
            </div>
            {roles.length === 0 ? (
              <p className="p-6 text-sm text-[#5C5C57]">
                Aucun barista supplémentaire assigné pour le moment. Vous disposez déjà de
                l’accès administrateur principal.
              </p>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E0] text-xs font-medium text-[#5C5C57]">
                    <th className="py-3 px-4">Membre</th>
                    <th className="py-3 px-4">Rôle</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0] text-sm">
                  {roles.map((r) => (
                    <tr key={r.userId}>
                      <td className="py-3 px-4 font-medium text-[#161616]">{r.displayName}</td>
                      <td className="py-3 px-4 text-xs text-[#5C5C57] capitalize">{r.role}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => void handleRemoveRole(r.userId)}
                          className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                        >
                          Retirer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}

      {/* Settings Tab */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-xl bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-5"
        >
          <h2 className="font-display text-xl text-[#161616]">
            Paramètres du programme
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                Nom du coffee shop
              </label>
              <input
                type="text"
                maxLength={60}
                required
                value={shopForm.shopName}
                onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">Ville</label>
              <input
                type="text"
                maxLength={60}
                required
                value={shopForm.city}
                onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5C57] mb-1">Adresse</label>
            <input
              type="text"
              maxLength={140}
              value={shopForm.address || ''}
              onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E5E5E0]">
            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                Tampons pour 1 café offert
              </label>
              <input
                type="number"
                min={3}
                max={20}
                required
                value={shopForm.stampsTarget}
                onChange={(e) =>
                  setShopForm({ ...shopForm, stampsTarget: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                Points par tampon
              </label>
              <input
                type="number"
                min={5}
                max={500}
                required
                value={shopForm.pointsPerStamp}
                onChange={(e) =>
                  setShopForm({ ...shopForm, pointsPerStamp: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5C57] mb-1">
                Bonus inscription (pts)
              </label>
              <input
                type="number"
                min={0}
                max={500}
                required
                value={shopForm.welcomeBonusPoints}
                onChange={(e) =>
                  setShopForm({ ...shopForm, welcomeBonusPoints: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F8F6] border border-[#D4D4CE] rounded-md text-[#161616]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] cursor-pointer disabled:opacity-60"
          >
            {savingSettings ? 'Enregistrement…' : 'Enregistrer les règles'}
          </button>
        </form>
      )}
    </div>
  );
}
