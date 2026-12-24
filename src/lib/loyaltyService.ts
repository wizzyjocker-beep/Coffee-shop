import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  clampString,
  computeTier,
  DEFAULT_SHOP_CONFIG,
  generateMemberCode,
  generateVoucherCode,
  MemberCard,
  PrivateProfile,
  Redemption,
  Reward,
  RewardCategory,
  RoleAssignment,
  sanitizeCode,
  sanitizeId,
  ShopConfig,
  StaffRole,
  STARTER_REWARDS,
  TransactionRecord,
} from './types';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export async function loadShopConfig(): Promise<ShopConfig> {
  const path = 'shopConfig/main';
  try {
    const snap = await getDoc(doc(db, 'shopConfig', 'main'));
    if (!snap.exists()) {
      return DEFAULT_SHOP_CONFIG;
    }
    const data = snap.data() as ShopConfig;
    return {
      shopName: data.shopName || DEFAULT_SHOP_CONFIG.shopName,
      city: data.city || DEFAULT_SHOP_CONFIG.city,
      address: data.address ?? DEFAULT_SHOP_CONFIG.address,
      stampsTarget: Number(data.stampsTarget) || DEFAULT_SHOP_CONFIG.stampsTarget,
      pointsPerStamp: Number(data.pointsPerStamp) || DEFAULT_SHOP_CONFIG.pointsPerStamp,
      welcomeBonusPoints:
        typeof data.welcomeBonusPoints === 'number'
          ? data.welcomeBonusPoints
          : DEFAULT_SHOP_CONFIG.welcomeBonusPoints,
      updatedAt: data.updatedAt ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveShopConfig(config: ShopConfig): Promise<void> {
  const path = 'shopConfig/main';
  const payload: Record<string, unknown> = {
    shopName: clampString(config.shopName, 60) || 'Kawa Club',
    city: clampString(config.city, 60) || 'Casablanca',
    stampsTarget: Math.max(3, Math.min(20, Math.round(config.stampsTarget))),
    pointsPerStamp: Math.max(5, Math.min(500, Math.round(config.pointsPerStamp))),
    welcomeBonusPoints: Math.max(0, Math.min(500, Math.round(config.welcomeBonusPoints))),
    updatedAt: serverTimestamp(),
  };
  const trimmedAddress = clampString(config.address || '', 140);
  if (trimmedAddress) {
    payload.address = trimmedAddress;
  }
  try {
    await setDoc(doc(db, 'shopConfig', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserRole(uid: string): Promise<StaffRole | null> {
  const path = `roles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'roles', uid));
    if (!snap.exists()) return null;
    const role = snap.data().role;
    return role === 'admin' || role === 'barista' ? role : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureMemberAccount(
  user: User,
  config: ShopConfig
): Promise<MemberCard> {
  const uid = sanitizeId(user.uid);
  const cardRef = doc(db, 'memberCards', uid);
  try {
    const existingSnap = await getDoc(cardRef);
    if (existingSnap.exists()) {
      return { id: existingSnap.id, ...(existingSnap.data() as Omit<MemberCard, 'id'>) };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberCards/${uid}`);
  }

  // Generate an unused memberCode
  let memberCode = generateMemberCode();
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const codeSnap = await getDoc(doc(db, 'memberCodes', memberCode));
      if (!codeSnap.exists()) break;
      memberCode = generateMemberCode();
    } catch {
      break;
    }
  }

  const displayName = clampString(user.displayName || user.email?.split('@')[0] || 'Client Kawa', 80) || 'Client Kawa';
  const email = clampString(user.email || `${uid}@kawa.local`, 160);
  const welcomePoints = Math.max(0, Math.min(500, Math.round(config.welcomeBonusPoints)));

  const batch = writeBatch(db);
  batch.set(doc(db, 'memberCodes', memberCode), {
    userId: uid,
    createdAt: serverTimestamp(),
  });
  batch.set(cardRef, {
    userId: uid,
    displayName,
    memberCode,
    stamps: 0,
    points: welcomePoints,
    lifetimeStamps: 0,
    lifetimePoints: welcomePoints,
    rewardsClaimed: 0,
    tier: 'Classique',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', uid, 'private', 'profile'), {
    userId: uid,
    email,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'transactions', makeDocId('tx-welcome')), {
    userId: uid,
    memberCode,
    displayName,
    type: 'welcome_bonus',
    stampsDelta: 0,
    pointsDelta: welcomePoints,
    note: `Bienvenue chez ${config.shopName}`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    const createdSnap = await getDoc(cardRef);
    return { id: createdSnap.id, ...(createdSnap.data() as Omit<MemberCard, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `memberCards/${uid}`);
  }
}

export async function loadPrivateProfile(uid: string): Promise<PrivateProfile | null> {
  const path = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (!snap.exists()) return null;
    return snap.data() as PrivateProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateMemberProfile(
  uid: string,
  displayName: string,
  email: string,
  phone: string
): Promise<void> {
  const cleanName = clampString(displayName, 80);
  const cleanEmail = clampString(email, 160);
  const cleanPhone = clampString(phone, 32);

  const batch = writeBatch(db);
  if (cleanName) {
    batch.update(doc(db, 'memberCards', uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
  }
  const profilePayload: Record<string, unknown> = {
    email: cleanEmail,
    updatedAt: serverTimestamp(),
  };
  if (cleanPhone) {
    profilePayload.phone = cleanPhone;
  }
  batch.update(doc(db, 'users', uid, 'private', 'profile'), profilePayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `memberCards/${uid}`);
  }
}

export async function loadRewards(includeInactive: boolean): Promise<Reward[]> {
  const path = 'rewards';
  try {
    const q = includeInactive
      ? query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50))
      : query(collection(db, path), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Reward, 'id'>) }));
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveReward(
  rewardId: string | null,
  data: {
    title: string;
    description: string;
    pointsCost: number;
    category: RewardCategory;
    imageUrl?: string;
    active: boolean;
    sortOrder: number;
  }
): Promise<string> {
  const id = rewardId ? sanitizeId(rewardId) : makeDocId('rwd');
  const payload: Record<string, unknown> = {
    title: clampString(data.title, 80),
    description: clampString(data.description, 240),
    pointsCost: Math.max(10, Math.min(50000, Math.round(data.pointsCost))),
    category: data.category,
    active: Boolean(data.active),
    sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder))),
    updatedAt: serverTimestamp(),
  };
  const trimmedImg = clampString(data.imageUrl || '', 300);
  if (trimmedImg) {
    payload.imageUrl = trimmedImg;
  }

  try {
    if (rewardId) {
      await updateDoc(doc(db, 'rewards', id), payload);
    } else {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'rewards', id), payload);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, rewardId ? OperationType.UPDATE : OperationType.CREATE, `rewards/${id}`);
  }
}

export async function deleteReward(rewardId: string): Promise<void> {
  const path = `rewards/${rewardId}`;
  try {
    await deleteDoc(doc(db, 'rewards', rewardId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterCatalog(): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'shopConfig', 'main'), {
    shopName: DEFAULT_SHOP_CONFIG.shopName,
    city: DEFAULT_SHOP_CONFIG.city,
    address: DEFAULT_SHOP_CONFIG.address,
    stampsTarget: DEFAULT_SHOP_CONFIG.stampsTarget,
    pointsPerStamp: DEFAULT_SHOP_CONFIG.pointsPerStamp,
    welcomeBonusPoints: DEFAULT_SHOP_CONFIG.welcomeBonusPoints,
    updatedAt: serverTimestamp(),
  });

  for (const item of STARTER_REWARDS) {
    const payload: Record<string, unknown> = {
      title: item.title,
      description: item.description,
      pointsCost: item.pointsCost,
      category: item.category,
      active: true,
      sortOrder: item.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (item.imageUrl) {
      payload.imageUrl = item.imageUrl;
    }
    batch.set(doc(db, 'rewards', item.id), payload);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'rewards');
  }
}

export async function claimReward(card: MemberCard, reward: Reward): Promise<Redemption> {
  if (card.points < reward.pointsCost) {
    throw new Error('Solde de points insuffisant pour cette récompense.');
  }
  const redemptionId = makeDocId('red');
  const voucherCode = generateVoucherCode();
  const nextPoints = card.points - reward.pointsCost;
  const nextClaimed = card.rewardsClaimed + 1;

  const batch = writeBatch(db);
  batch.update(doc(db, 'memberCards', card.userId), {
    points: nextPoints,
    rewardsClaimed: nextClaimed,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'redemptions', redemptionId), {
    userId: card.userId,
    memberCode: card.memberCode,
    displayName: card.displayName,
    rewardId: reward.id,
    rewardTitle: clampString(reward.title, 80),
    pointsCost: reward.pointsCost,
    voucherCode,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'transactions', makeDocId('tx-claim')), {
    userId: card.userId,
    memberCode: card.memberCode,
    displayName: card.displayName,
    type: 'reward_claimed',
    stampsDelta: 0,
    pointsDelta: -reward.pointsCost,
    note: clampString(`Bon généré : ${reward.title} (${voucherCode})`, 160),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    const snap = await getDoc(doc(db, 'redemptions', redemptionId));
    return { id: snap.id, ...(snap.data() as Omit<Redemption, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `redemptions/${redemptionId}`);
  }
}

export async function loadMyRedemptions(uid: string): Promise<Redemption[]> {
  const path = 'redemptions';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Redemption, 'id'>) }));
  } catch (error) {
    // Fallback without orderBy in case composite index is still building
    try {
      const qFallback = query(collection(db, path), where('userId', '==', uid), limit(30));
      const snap = await getDocs(qFallback);
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Redemption, 'id'>) }));
      return list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function loadPendingRedemptions(): Promise<Redemption[]> {
  const path = 'redemptions';
  try {
    const q = query(collection(db, path), where('status', '==', 'pending'), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Redemption, 'id'>) }));
    return list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllRedemptions(maxCount = 40): Promise<Redemption[]> {
  const path = 'redemptions';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Redemption, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadMyTransactions(uid: string): Promise<TransactionRecord[]> {
  const path = 'transactions';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TransactionRecord, 'id'>) }));
  } catch {
    try {
      const qFallback = query(collection(db, path), where('userId', '==', uid), limit(40));
      const snap = await getDocs(qFallback);
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TransactionRecord, 'id'>) }));
      return list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function loadRecentTransactions(maxCount = 50): Promise<TransactionRecord[]> {
  const path = 'transactions';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TransactionRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadRecentMembers(maxCount = 50): Promise<MemberCard[]> {
  const path = 'memberCards';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemberCard, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function lookupMemberByCode(rawCode: string): Promise<MemberCard | null> {
  const code = sanitizeCode(rawCode);
  if (code.length < 4) return null;
  try {
    const codeSnap = await getDoc(doc(db, 'memberCodes', code));
    if (!codeSnap.exists()) return null;
    const uid = codeSnap.data().userId as string;
    const cardSnap = await getDoc(doc(db, 'memberCards', uid));
    if (!cardSnap.exists()) return null;
    return { id: cardSnap.id, ...(cardSnap.data() as Omit<MemberCard, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberCodes/${code}`);
  }
}

export async function awardStampsAndPoints(params: {
  card: MemberCard;
  stampsDelta: number;
  pointsDelta: number;
  note: string;
  staffId: string;
  staffName: string;
}): Promise<void> {
  const { card, stampsDelta, pointsDelta, note, staffId, staffName } = params;
  const cleanStamps = Math.max(0, Math.min(20, Math.round(stampsDelta)));
  const cleanPoints = Math.max(0, Math.min(10000, Math.round(pointsDelta)));
  if (cleanStamps === 0 && cleanPoints === 0) return;

  const nextStamps = Math.min(100, card.stamps + cleanStamps);
  const nextPoints = Math.min(1000000, card.points + cleanPoints);
  const nextLifetimeStamps = card.lifetimeStamps + cleanStamps;
  const nextLifetimePoints = card.lifetimePoints + cleanPoints;
  const nextTier = computeTier(nextLifetimePoints);

  const batch = writeBatch(db);
  batch.update(doc(db, 'memberCards', card.userId), {
    stamps: nextStamps,
    points: nextPoints,
    lifetimeStamps: nextLifetimeStamps,
    lifetimePoints: nextLifetimePoints,
    tier: nextTier,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'transactions', makeDocId('tx-award')), {
    userId: card.userId,
    memberCode: card.memberCode,
    displayName: card.displayName,
    type: cleanStamps > 0 ? 'stamp_earned' : 'points_earned',
    stampsDelta: cleanStamps,
    pointsDelta: cleanPoints,
    note: clampString(note || 'Passage au comptoir', 160),
    staffId: sanitizeId(staffId),
    staffName: clampString(staffName || 'Barista', 80),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `memberCards/${card.userId}`);
  }
}

export async function redeemFreeCoffeeStampCard(params: {
  card: MemberCard;
  stampsTarget: number;
  staffId: string;
  staffName: string;
}): Promise<void> {
  const { card, stampsTarget, staffId, staffName } = params;
  if (card.stamps < stampsTarget) {
    throw new Error(`La carte compte ${card.stamps}/${stampsTarget} tampons.`);
  }
  const nextStamps = Math.max(0, card.stamps - stampsTarget);
  const nextClaimed = card.rewardsClaimed + 1;

  const batch = writeBatch(db);
  batch.update(doc(db, 'memberCards', card.userId), {
    stamps: nextStamps,
    rewardsClaimed: nextClaimed,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'transactions', makeDocId('tx-free')), {
    userId: card.userId,
    memberCode: card.memberCode,
    displayName: card.displayName,
    type: 'free_drink_redeemed',
    stampsDelta: -stampsTarget,
    pointsDelta: 0,
    note: clampString(`Café offert validé (${stampsTarget} tampons utilisés)`, 160),
    staffId: sanitizeId(staffId),
    staffName: clampString(staffName || 'Barista', 80),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `memberCards/${card.userId}`);
  }
}

export async function processVoucher(params: {
  redemption: Redemption;
  action: 'redeem' | 'cancel';
  staffId: string;
  staffName: string;
}): Promise<void> {
  const { redemption, action, staffId, staffName } = params;
  const cleanStaffId = sanitizeId(staffId);
  const cleanStaffName = clampString(staffName || 'Barista', 80);

  const batch = writeBatch(db);
  if (action === 'redeem') {
    batch.update(doc(db, 'redemptions', redemption.id), {
      status: 'redeemed',
      redeemedBy: cleanStaffId,
      redeemedByName: cleanStaffName,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'transactions', makeDocId('tx-vok')), {
      userId: redemption.userId,
      memberCode: redemption.memberCode,
      displayName: redemption.displayName,
      type: 'voucher_redeemed',
      stampsDelta: 0,
      pointsDelta: 0,
      note: clampString(`Bon ${redemption.voucherCode} remis : ${redemption.rewardTitle}`, 160),
      staffId: cleanStaffId,
      staffName: cleanStaffName,
      createdAt: serverTimestamp(),
    });
  } else {
    const cardSnap = await getDoc(doc(db, 'memberCards', redemption.userId));
    if (!cardSnap.exists()) {
      throw new Error('Carte client introuvable.');
    }
    const cardData = cardSnap.data() as MemberCard;
    batch.update(doc(db, 'memberCards', redemption.userId), {
      points: cardData.points + redemption.pointsCost,
      rewardsClaimed: Math.max(0, cardData.rewardsClaimed - 1),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'redemptions', redemption.id), {
      status: 'cancelled',
      redeemedBy: cleanStaffId,
      redeemedByName: cleanStaffName,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'transactions', makeDocId('tx-vcx')), {
      userId: redemption.userId,
      memberCode: redemption.memberCode,
      displayName: redemption.displayName,
      type: 'voucher_cancelled',
      stampsDelta: 0,
      pointsDelta: redemption.pointsCost,
      note: clampString(`Bon ${redemption.voucherCode} annulé et remboursé`, 160),
      staffId: cleanStaffId,
      staffName: cleanStaffName,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `redemptions/${redemption.id}`);
  }
}

export async function loadRoles(): Promise<RoleAssignment[]> {
  const path = 'roles';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoleAssignment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function assignRole(params: {
  targetUserId: string;
  role: StaffRole;
  displayName: string;
  adminUserId: string;
}): Promise<void> {
  const uid = sanitizeId(params.targetUserId);
  if (!uid) throw new Error('Identifiant utilisateur invalide.');
  try {
    await setDoc(doc(db, 'roles', uid), {
      userId: uid,
      role: params.role,
      displayName: clampString(params.displayName || 'Membre équipe', 80),
      assignedBy: sanitizeId(params.adminUserId),
      assignedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `roles/${uid}`);
  }
}

export async function removeRole(targetUserId: string): Promise<void> {
  const uid = sanitizeId(targetUserId);
  try {
    await deleteDoc(doc(db, 'roles', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `roles/${uid}`);
  }
}
