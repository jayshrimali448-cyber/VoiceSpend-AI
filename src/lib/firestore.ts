import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  arrayUnion,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  BudgetRecord,
  GroupExpenseRecord,
  GroupMemberRecord,
  GroupRecord,
  IncomeRecord,
  Language,
  NotificationRecord,
  ReminderRecord,
  SavingsGoalRecord,
  SettlementRecord,
  ThemeMode,
  TransactionRecord,
  UserProfile,
} from '../types';

function makeId(prefix: string): string {
  const rand = crypto.getRandomValues(new Uint32Array(2));
  return `${prefix}_${Date.now().toString(36)}_${rand[0].toString(36)}${rand[1].toString(36).slice(0, 4)}`;
}

function makeInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes)
    .map((b) => chars[b % chars.length])
    .join('');
}

// ================= USER PROFILE =================

export async function getOrCreateUserProfile(params: {
  uid: string;
  email: string;
  name: string;
  photoUrl?: string | null;
  preferredLanguage?: Language;
  preferredTheme?: ThemeMode;
}): Promise<UserProfile> {
  const ref = doc(db, 'users', params.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: params.uid,
      name: (params.name || params.email.split('@')[0] || 'User').slice(0, 100),
      email: params.email.slice(0, 160),
      language: params.preferredLanguage || 'en',
      theme: params.preferredTheme || 'dark',
      role: 'user',
      monthlyBudget: 15000,
      savingsTarget: 5000,
      ...(params.photoUrl ? { photoUrl: params.photoUrl.slice(0, 500) } : {}),
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<Pick<UserProfile, 'name' | 'photoUrl' | 'language' | 'theme' | 'monthlyBudget' | 'savingsTarget'>>
): Promise<void> {
  const ref = doc(db, 'users', uid);
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.name !== undefined) payload.name = patch.name.trim().slice(0, 100);
    if (patch.photoUrl !== undefined) payload.photoUrl = patch.photoUrl.slice(0, 500);
    if (patch.language !== undefined) payload.language = patch.language;
    if (patch.theme !== undefined) payload.theme = patch.theme;
    if (patch.monthlyBudget !== undefined) payload.monthlyBudget = Math.max(0, Number(patch.monthlyBudget) || 0);
    if (patch.savingsTarget !== undefined) payload.savingsTarget = Math.max(0, Number(patch.savingsTarget) || 0);
    await updateDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

// ================= TRANSACTIONS (EXPENSES) =================

export async function fetchTransactions(uid: string): Promise<TransactionRecord[]> {
  const path = `users/${uid}/transactions`;
  try {
    const q = query(collection(db, path), orderBy('date', 'desc'), limit(400));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TransactionRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addTransaction(
  uid: string,
  data: Omit<TransactionRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<TransactionRecord> {
  const id = makeId('tx');
  const path = `users/${uid}/transactions/${id}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    amount: Math.round(Math.max(0.01, Number(data.amount)) * 100) / 100,
    category: data.category,
    paymentMethod: data.paymentMethod,
    description: data.description.trim().slice(0, 200),
    date: data.date,
    ...(data.notes?.trim() ? { notes: data.notes.trim().slice(0, 600) } : {}),
    ...(data.tags && data.tags.length > 0 ? { tags: data.tags.slice(0, 10).map((t) => String(t).trim().slice(0, 32)).filter(Boolean) } : {}),
    ...(data.rawSpeech?.trim() ? { rawSpeech: data.rawSpeech.trim().slice(0, 600) } : {}),
    ...(data.receiptName?.trim() ? { receiptName: data.receiptName.trim().slice(0, 200) } : {}),
    ...(data.language ? { language: data.language } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id, ...data, ownerId: uid };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  uid: string,
  id: string,
  patch: Partial<Omit<TransactionRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `users/${uid}/transactions/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.amount !== undefined) payload.amount = Math.round(Math.max(0.01, Number(patch.amount)) * 100) / 100;
  if (patch.category !== undefined) payload.category = patch.category;
  if (patch.paymentMethod !== undefined) payload.paymentMethod = patch.paymentMethod;
  if (patch.description !== undefined) payload.description = patch.description.trim().slice(0, 200);
  if (patch.date !== undefined) payload.date = patch.date;
  if (patch.notes !== undefined) payload.notes = patch.notes.trim().slice(0, 600);
  if (patch.tags !== undefined) payload.tags = patch.tags.slice(0, 10).map((t) => String(t).trim().slice(0, 32)).filter(Boolean);
  if (patch.receiptName !== undefined) payload.receiptName = patch.receiptName.trim().slice(0, 200);
  try {
    await updateDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/transactions/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ================= INCOME =================

export async function fetchIncome(uid: string): Promise<IncomeRecord[]> {
  const path = `users/${uid}/income`;
  try {
    const q = query(collection(db, path), orderBy('date', 'desc'), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<IncomeRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addIncome(
  uid: string,
  data: Omit<IncomeRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<IncomeRecord> {
  const id = makeId('inc');
  const path = `users/${uid}/income/${id}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    amount: Math.round(Math.max(0.01, Number(data.amount)) * 100) / 100,
    source: data.source,
    description: data.description.trim().slice(0, 200),
    date: data.date,
    recurring: Boolean(data.recurring),
    frequency: data.frequency,
    ...(data.paymentMethod ? { paymentMethod: data.paymentMethod } : {}),
    ...(data.notes?.trim() ? { notes: data.notes.trim().slice(0, 600) } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id, ...data, ownerId: uid };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteIncome(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/income/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ================= BUDGETS =================

export async function fetchBudgets(uid: string): Promise<BudgetRecord[]> {
  const path = `users/${uid}/budgets`;
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BudgetRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertBudget(
  uid: string,
  data: Omit<BudgetRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<BudgetRecord> {
  const id = data.id || `bud_${data.scope}_${data.category || 'all'}_${data.monthKey}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `users/${uid}/budgets/${id}`;
  try {
    const snap = await getDoc(doc(db, path));
    if (snap.exists()) {
      await updateDoc(doc(db, path), {
        scope: data.scope,
        ...(data.category ? { category: data.category.slice(0, 40) } : {}),
        limit: Math.max(0, Number(data.limit)),
        monthKey: data.monthKey,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), {
        ownerId: uid,
        scope: data.scope,
        ...(data.category ? { category: data.category.slice(0, 40) } : {}),
        limit: Math.max(0, Number(data.limit)),
        monthKey: data.monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ownerId: uid, scope: data.scope, category: data.category, limit: data.limit, monthKey: data.monthKey };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteBudget(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/budgets/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ================= SAVINGS GOALS =================

export async function fetchSavingsGoals(uid: string): Promise<SavingsGoalRecord[]> {
  const path = `users/${uid}/savingsGoals`;
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavingsGoalRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addSavingsGoal(
  uid: string,
  data: Omit<SavingsGoalRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<SavingsGoalRecord> {
  const id = makeId('goal');
  const path = `users/${uid}/savingsGoals/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      title: data.title.trim().slice(0, 120),
      targetAmount: Math.max(1, Number(data.targetAmount)),
      currentAmount: Math.max(0, Number(data.currentAmount)),
      targetDate: data.targetDate,
      ...(data.notes?.trim() ? { notes: data.notes.trim().slice(0, 400) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ownerId: uid, ...data };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateSavingsGoal(
  uid: string,
  id: string,
  patch: Partial<Pick<SavingsGoalRecord, 'title' | 'targetAmount' | 'currentAmount' | 'targetDate' | 'notes'>>
): Promise<void> {
  const path = `users/${uid}/savingsGoals/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) payload.title = patch.title.trim().slice(0, 120);
  if (patch.targetAmount !== undefined) payload.targetAmount = Math.max(1, Number(patch.targetAmount));
  if (patch.currentAmount !== undefined) payload.currentAmount = Math.max(0, Number(patch.currentAmount));
  if (patch.targetDate !== undefined) payload.targetDate = patch.targetDate;
  if (patch.notes !== undefined) payload.notes = patch.notes.trim().slice(0, 400);
  try {
    await updateDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSavingsGoal(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/savingsGoals/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ================= REMINDERS =================

export async function fetchReminders(uid: string): Promise<ReminderRecord[]> {
  const path = `users/${uid}/reminders`;
  try {
    const q = query(collection(db, path), orderBy('dueDate', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReminderRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addReminder(
  uid: string,
  data: Omit<ReminderRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<ReminderRecord> {
  const id = makeId('rem');
  const path = `users/${uid}/reminders/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      title: data.title.trim().slice(0, 120),
      category: data.category,
      amount: Math.max(0, Number(data.amount)),
      dueDate: data.dueDate,
      recurring: Boolean(data.recurring),
      frequency: data.frequency,
      paid: Boolean(data.paid),
      ...(data.notes?.trim() ? { notes: data.notes.trim().slice(0, 400) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ownerId: uid, ...data };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateReminderPaid(uid: string, id: string, paid: boolean): Promise<void> {
  const path = `users/${uid}/reminders/${id}`;
  try {
    await updateDoc(doc(db, path), { paid, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteReminder(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/reminders/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ================= NOTIFICATIONS =================

export async function fetchNotifications(uid: string): Promise<NotificationRecord[]> {
  const path = `users/${uid}/notifications`;
  try {
    const q = query(collection(db, path), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function markNotificationRead(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/notifications/${id}`;
  try {
    await updateDoc(doc(db, path), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ================= FRIENDS GROUPS =================

export async function fetchUserGroups(uid: string): Promise<GroupRecord[]> {
  try {
    const q = query(collection(db, 'groups'), where('memberIds', 'array-contains', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'groups');
  }
}

export async function createGroup(params: {
  uid: string;
  ownerName: string;
  ownerEmail: string;
  name: string;
  description?: string;
  category: GroupRecord['category'];
  initialFriends?: Array<{ name: string; email?: string }>;
}): Promise<GroupRecord> {
  const groupId = makeId('grp');
  const inviteCode = makeInviteCode();
  const ownerMemberId = makeId('mem');

  try {
    const batch = writeBatch(db);
    const groupRef = doc(db, 'groups', groupId);
    const inviteRef = doc(db, 'groupInvites', inviteCode);
    const ownerMemRef = doc(db, `groups/${groupId}/members`, ownerMemberId);

    const groupData = {
      name: params.name.trim().slice(0, 120),
      ...(params.description?.trim() ? { description: params.description.trim().slice(0, 400) } : {}),
      category: params.category,
      ownerId: params.uid,
      memberIds: [params.uid],
      inviteCode,
      currency: 'INR' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(groupRef, groupData);
    batch.set(inviteRef, {
      groupId,
      groupName: params.name.trim().slice(0, 120),
      ownerId: params.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(ownerMemRef, {
      groupId,
      name: params.ownerName.trim().slice(0, 100),
      ...(params.ownerEmail ? { email: params.ownerEmail.slice(0, 160) } : {}),
      userId: params.uid,
      role: 'owner',
      addedBy: params.uid,
      createdAt: serverTimestamp(),
    });

    for (const f of (params.initialFriends || []).slice(0, 15)) {
      if (!f.name.trim()) continue;
      const mId = makeId('mem');
      batch.set(doc(db, `groups/${groupId}/members`, mId), {
        groupId,
        name: f.name.trim().slice(0, 100),
        ...(f.email?.trim() ? { email: f.email.trim().slice(0, 160) } : {}),
        role: 'member',
        addedBy: params.uid,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { id: groupId, ...groupData };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `groups/${groupId}`);
  }
}

export async function joinGroupByInviteCode(params: {
  inviteCode: string;
  uid: string;
  name: string;
  email: string;
}): Promise<string> {
  const code = params.inviteCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 6) throw new Error('INVALID_INVITE_CODE');
  const inviteRef = doc(db, 'groupInvites', code);
  try {
    const inviteSnap = await getDoc(inviteRef);
    if (!inviteSnap.exists()) throw new Error('INVITE_NOT_FOUND');
    const invite = inviteSnap.data() as { groupId: string; groupName: string };
    const groupRef = doc(db, 'groups', invite.groupId);
    await updateDoc(groupRef, {
      memberIds: arrayUnion(params.uid),
      updatedAt: serverTimestamp(),
    });
    const memberId = makeId('mem');
    await setDoc(doc(db, `groups/${invite.groupId}/members`, memberId), {
      groupId: invite.groupId,
      name: params.name.trim().slice(0, 100),
      ...(params.email ? { email: params.email.slice(0, 160) } : {}),
      userId: params.uid,
      role: 'member',
      addedBy: params.uid,
      createdAt: serverTimestamp(),
    });
    return invite.groupId;
  } catch (err) {
    if (err instanceof Error && (err.message === 'INVALID_INVITE_CODE' || err.message === 'INVITE_NOT_FOUND')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `groupInvites/${code}`);
  }
}

export async function deleteGroup(groupId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'groups', groupId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `groups/${groupId}`);
  }
}

export async function fetchGroupDetails(groupId: string): Promise<{
  group: GroupRecord | null;
  members: GroupMemberRecord[];
  expenses: GroupExpenseRecord[];
  settlements: SettlementRecord[];
}> {
  try {
    const [gSnap, mSnap, eSnap, sSnap] = await Promise.all([
      getDoc(doc(db, 'groups', groupId)),
      getDocs(query(collection(db, `groups/${groupId}/members`), limit(50))),
      getDocs(query(collection(db, `groups/${groupId}/expenses`), orderBy('date', 'desc'), limit(200))),
      getDocs(query(collection(db, `groups/${groupId}/settlements`), limit(200))),
    ]);
    return {
      group: gSnap.exists() ? ({ id: gSnap.id, ...(gSnap.data() as Omit<GroupRecord, 'id'>) }) : null,
      members: mSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupMemberRecord, 'id'>) })),
      expenses: eSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupExpenseRecord, 'id'>) })),
      settlements: sSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SettlementRecord, 'id'>) })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `groups/${groupId}`);
  }
}

export async function addGroupMember(
  groupId: string,
  addedBy: string,
  name: string,
  email?: string
): Promise<GroupMemberRecord> {
  const id = makeId('mem');
  const path = `groups/${groupId}/members/${id}`;
  try {
    await setDoc(doc(db, path), {
      groupId,
      name: name.trim().slice(0, 100),
      ...(email?.trim() ? { email: email.trim().slice(0, 160) } : {}),
      role: 'member',
      addedBy,
      createdAt: serverTimestamp(),
    });
    return { id, groupId, name: name.trim(), email: email?.trim(), role: 'member', addedBy };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeToGroupDetails(
  groupId: string,
  handlers: {
    onMembers: (members: GroupMemberRecord[]) => void;
    onExpenses: (expenses: GroupExpenseRecord[]) => void;
    onSettlements: (settlements: SettlementRecord[]) => void;
    onError?: (err: unknown) => void;
  }
): () => void {
  const unsubMembers = onSnapshot(
    query(collection(db, `groups/${groupId}/members`), limit(50)),
    (snap) => {
      handlers.onMembers(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupMemberRecord, 'id'>) }))
      );
    },
    (err) => handlers.onError?.(err)
  );
  const unsubExpenses = onSnapshot(
    query(collection(db, `groups/${groupId}/expenses`), orderBy('date', 'desc'), limit(200)),
    (snap) => {
      handlers.onExpenses(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupExpenseRecord, 'id'>) }))
      );
    },
    (err) => handlers.onError?.(err)
  );
  const unsubSettlements = onSnapshot(
    query(collection(db, `groups/${groupId}/settlements`), limit(200)),
    (snap) => {
      handlers.onSettlements(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SettlementRecord, 'id'>) }))
      );
    },
    (err) => handlers.onError?.(err)
  );
  return () => {
    unsubMembers();
    unsubExpenses();
    unsubSettlements();
  };
}

export async function addGroupExpense(
  groupId: string,
  createdBy: string,
  data: Omit<GroupExpenseRecord, 'id' | 'groupId' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<GroupExpenseRecord> {
  const id = makeId('gexp');
  const path = `groups/${groupId}/expenses/${id}`;
  try {
    await setDoc(doc(db, path), {
      groupId,
      createdBy,
      title: data.title.trim().slice(0, 200),
      amount: Math.round(Math.max(0.01, Number(data.amount)) * 100) / 100,
      category: data.category.slice(0, 40),
      date: data.date,
      splitType: data.splitType,
      payers: data.payers.filter((p) => p.amount > 0),
      shares: data.shares
        .filter((s) => s.amount >= 0)
        .map((s) => ({
          memberId: s.memberId,
          amount: Math.round(s.amount * 100) / 100,
          paid: Boolean(s.paid),
        })),
      excludedMemberIds: data.excludedMemberIds || [],
      ...(data.notes?.trim() ? { notes: data.notes.trim().slice(0, 400) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, groupId, createdBy, ...data };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateGroupExpense(
  groupId: string,
  expenseId: string,
  data: Omit<GroupExpenseRecord, 'id' | 'groupId' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `groups/${groupId}/expenses/${expenseId}`;
  try {
    const payload: Record<string, unknown> = {
      title: data.title.trim().slice(0, 200),
      amount: Math.round(Math.max(0.01, Number(data.amount)) * 100) / 100,
      category: data.category.slice(0, 40),
      date: data.date,
      splitType: data.splitType,
      payers: data.payers.filter((p) => p.amount > 0),
      shares: data.shares
        .filter((s) => s.amount >= 0)
        .map((s) => ({
          memberId: s.memberId,
          amount: Math.round(s.amount * 100) / 100,
          paid: Boolean(s.paid),
        })),
      excludedMemberIds: data.excludedMemberIds || [],
      updatedAt: serverTimestamp(),
    };
    if (data.notes !== undefined) {
      payload.notes = data.notes.trim().slice(0, 400);
    }
    await updateDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateGroupExpenseShares(
  groupId: string,
  expenseId: string,
  shares: GroupExpenseRecord['shares']
): Promise<void> {
  const path = `groups/${groupId}/expenses/${expenseId}`;
  try {
    await updateDoc(doc(db, path), {
      shares: shares.map((s) => ({
        memberId: s.memberId,
        amount: Math.round(Math.max(0, Number(s.amount) || 0) * 100) / 100,
        paid: Boolean(s.paid),
      })),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteGroupExpense(groupId: string, expenseId: string): Promise<void> {
  const path = `groups/${groupId}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function recordSettlement(
  groupId: string,
  recordedBy: string,
  data: {
    fromMemberId: string;
    toMemberId: string;
    amount: number;
    status: 'pending' | 'confirmed';
    method?: string;
    note?: string;
  }
): Promise<SettlementRecord> {
  const id = makeId('set');
  const path = `groups/${groupId}/settlements/${id}`;
  try {
    await setDoc(doc(db, path), {
      groupId,
      fromMemberId: data.fromMemberId,
      toMemberId: data.toMemberId,
      amount: Math.round(Math.max(0.01, Number(data.amount)) * 100) / 100,
      status: data.status,
      ...(data.method?.trim() ? { method: data.method.trim().slice(0, 60) } : {}),
      ...(data.note?.trim() ? { note: data.note.trim().slice(0, 300) } : {}),
      recordedBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, groupId, recordedBy, ...data };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function confirmSettlement(groupId: string, settlementId: string): Promise<void> {
  const path = `groups/${groupId}/settlements/${settlementId}`;
  try {
    await updateDoc(doc(db, path), {
      status: 'confirmed',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ================= SUPPORT & ACCOUNT DELETION =================

export async function submitSupportRequest(params: {
  uid: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = makeId('sup');
  const path = `supportRequests/${id}`;
  try {
    await setDoc(doc(db, path), {
      userId: params.uid,
      name: params.name.trim().slice(0, 100),
      email: params.email.trim().slice(0, 160),
      subject: params.subject.trim().slice(0, 160),
      message: params.message.trim().slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteAllUserFirestoreData(uid: string): Promise<void> {
  const subcollections = ['transactions', 'income', 'budgets', 'savingsGoals', 'reminders', 'notifications'];
  for (const sub of subcollections) {
    const snap = await getDocs(collection(db, `users/${uid}/${sub}`));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(doc(db, 'users', uid));
}
