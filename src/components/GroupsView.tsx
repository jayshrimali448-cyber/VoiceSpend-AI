import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Pencil,
  Plus,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  addGroupExpense,
  addGroupMember,
  confirmSettlement,
  createGroup,
  deleteGroup,
  deleteGroupExpense,
  joinGroupByInviteCode,
  recordSettlement,
  subscribeToGroupDetails,
  updateGroupExpense,
  updateGroupExpenseShares,
} from '../lib/firestore';
import {
  computeGroupBalances,
  getExpensePendingInfo,
  isSharePaidByDefault,
} from '../lib/groupMath';
import { exportSheetsToExcel } from '../lib/exports';
import { formatCurrency, formatDateLocalized, getT } from '../i18n';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type GroupExpenseRecord,
  type GroupMemberRecord,
  type GroupRecord,
  type Language,
  type PageId,
  type PlanId,
  type SettlementRecord,
  type UserProfile,
} from '../types';

interface Props {
  user: UserProfile;
  language: Language;
  planId: PlanId;
  groups: GroupRecord[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string | null) => void;
  onRefreshGroups: () => Promise<void>;
  onNavigate: (page: PageId) => void;
}

type FormSplitMode = 'per_person' | 'equal' | 'custom' | 'percentage';

const QUICK_PRESETS: Record<string, Array<{ label: string; category: ExpenseCategory }>> = {
  mr: [
    { label: 'चहा', category: 'food' },
    { label: 'नाश्ता', category: 'food' },
    { label: 'जेवण', category: 'food' },
    { label: 'प्रवास', category: 'travel' },
    { label: 'पेट्रोल', category: 'petrol' },
    { label: 'खरेदी', category: 'shopping' },
  ],
  hi: [
    { label: 'चाय', category: 'food' },
    { label: 'नाश्ता', category: 'food' },
    { label: 'लंच', category: 'food' },
    { label: 'यात्रा', category: 'travel' },
    { label: 'पेट्रोल', category: 'petrol' },
    { label: 'शॉपिंग', category: 'shopping' },
  ],
  en: [
    { label: 'Tea', category: 'food' },
    { label: 'Snacks', category: 'food' },
    { label: 'Lunch', category: 'food' },
    { label: 'Travel', category: 'travel' },
    { label: 'Petrol', category: 'petrol' },
    { label: 'Shopping', category: 'shopping' },
  ],
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function GroupsView({
  user,
  language,
  planId,
  groups,
  selectedGroupId,
  onSelectGroup,
  onRefreshGroups,
  onNavigate,
}: Props) {
  const t = getT(language);
  const presets = QUICK_PRESETS[language] || QUICK_PRESETS.en;

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState<GroupRecord['category']>('trip');
  const [friendsText, setFriendsText] = useState('');
  const [inviteInput, setInviteInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Real-time synced group detail state
  const [members, setMembers] = useState<GroupMemberRecord[]>([]);
  const [expenses, setExpenses] = useState<GroupExpenseRecord[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Add / Edit Expense Form State
  const [showExpForm, setShowExpForm] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<string>('food');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [formMode, setFormMode] = useState<FormSplitMode>('per_person');
  const [perPersonInput, setPerPersonInput] = useState('');
  const [totalInput, setTotalInput] = useState('');
  const [multiPayerMode, setMultiPayerMode] = useState(false);
  const [singlePayerId, setSinglePayerId] = useState<string>('');
  const [payerAmounts, setPayerAmounts] = useState<Record<string, string>>({});
  const [shareValues, setShareValues] = useState<Record<string, string>>({});
  const [excluded, setExcluded] = useState<Record<string, boolean>>({});
  const [expNotes, setExpNotes] = useState('');

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  // Live Firestore subscription for selected group
  useEffect(() => {
    if (!selectedGroupId) return;
    setMembers([]);
    setExpenses([]);
    setSettlements([]);
    setPendingDeleteId(null);
    setDetailLoading(true);
    setError(null);
    let membersLoaded = false;
    let expensesLoaded = false;
    let settlementsLoaded = false;
    const maybeDone = () => {
      if (membersLoaded && expensesLoaded && settlementsLoaded) {
        setDetailLoading(false);
      }
    };

    const unsubscribe = subscribeToGroupDetails(selectedGroupId, {
      onMembers: (m) => {
        setMembers(m);
        membersLoaded = true;
        maybeDone();
      },
      onExpenses: (e) => {
        setExpenses(e);
        expensesLoaded = true;
        maybeDone();
      },
      onSettlements: (s) => {
        setSettlements(s);
        settlementsLoaded = true;
        maybeDone();
      },
      onError: () => {
        setError('Could not synchronize group details.');
        setDetailLoading(false);
      },
    });

    return () => {
      unsubscribe();
    };
  }, [selectedGroupId]);

  // Keep singlePayerId defaulted to current user's member record (or first member)
  useEffect(() => {
    if (members.length === 0) return;
    if (!singlePayerId || !members.some((m) => m.id === singlePayerId)) {
      const me = members.find((m) => m.userId === user.uid);
      setSinglePayerId(me ? me.id : members[0].id);
    }
  }, [members, singlePayerId, user.uid]);

  const { totalSpent, totalPending, balances, transfers } = useMemo(
    () => computeGroupBalances(members, expenses, settlements),
    [members, expenses, settlements]
  );

  const includedMembers = useMemo(
    () => members.filter((m) => !excluded[m.id]),
    [members, excluded]
  );

  const computedTotal = useMemo(() => {
    if (multiPayerMode) {
      return round2(members.reduce((s, m) => s + Math.max(0, Number(payerAmounts[m.id] || 0)), 0));
    }
    if (formMode === 'per_person') {
      const per = Math.max(0, Number(perPersonInput || 0));
      return round2(per * includedMembers.length);
    }
    if (formMode === 'custom') {
      return round2(includedMembers.reduce((s, m) => s + Math.max(0, Number(shareValues[m.id] || 0)), 0));
    }
    return round2(Math.max(0, Number(totalInput || 0)));
  }, [multiPayerMode, members, payerAmounts, formMode, perPersonInput, includedMembers, shareValues, totalInput]);

  const computedPerPerson = useMemo(() => {
    if (includedMembers.length === 0) return 0;
    if (formMode === 'per_person' && !multiPayerMode) {
      return round2(Math.max(0, Number(perPersonInput || 0)));
    }
    return round2(computedTotal / includedMembers.length);
  }, [includedMembers.length, formMode, multiPayerMode, perPersonInput, computedTotal]);

  function resetExpenseForm() {
    setEditingExpenseId(null);
    setExpTitle('');
    setExpCat('food');
    setExpDate(new Date().toISOString().slice(0, 10));
    setFormMode('per_person');
    setPerPersonInput('');
    setTotalInput('');
    setMultiPayerMode(false);
    const me = members.find((m) => m.userId === user.uid);
    setSinglePayerId(me ? me.id : members[0]?.id || '');
    setPayerAmounts({});
    setShareValues({});
    setExcluded({});
    setExpNotes('');
    setError(null);
  }

  function openAddExpense() {
    resetExpenseForm();
    setShowExpForm(true);
  }

  function openEditExpense(exp: GroupExpenseRecord) {
    setError(null);
    setEditingExpenseId(exp.id);
    setExpTitle(exp.title);
    setExpCat(exp.category || 'food');
    setExpDate(exp.date);
    setExpNotes(exp.notes || '');

    const excludedMap: Record<string, boolean> = {};
    for (const m of members) {
      const inShares = exp.shares.some((s) => s.memberId === m.id);
      if (!inShares) excludedMap[m.id] = true;
    }
    setExcluded(excludedMap);

    if (exp.payers.length > 1) {
      setMultiPayerMode(true);
      const pm: Record<string, string> = {};
      for (const p of exp.payers) pm[p.memberId] = String(p.amount);
      setPayerAmounts(pm);
    } else {
      setMultiPayerMode(false);
      setSinglePayerId(exp.payers[0]?.memberId || members[0]?.id || '');
      setPayerAmounts({});
    }

    const activeCount = Math.max(1, exp.shares.length);
    setTotalInput(String(exp.amount));
    setPerPersonInput(String(round2(exp.amount / activeCount)));

    if (exp.splitType === 'custom') {
      setFormMode('custom');
      const sv: Record<string, string> = {};
      for (const s of exp.shares) sv[s.memberId] = String(s.amount);
      setShareValues(sv);
    } else if (exp.splitType === 'percentage') {
      setFormMode('percentage');
      const sv: Record<string, string> = {};
      for (const s of exp.shares) {
        sv[s.memberId] = exp.amount > 0 ? String(round2((s.amount / exp.amount) * 100)) : '0';
      }
      setShareValues(sv);
    } else {
      const firstAmt = exp.shares[0]?.amount || 0;
      const allSame = exp.shares.every((s) => Math.abs(s.amount - firstAmt) < 0.05);
      setFormMode(allSame ? 'per_person' : 'equal');
      setShareValues({});
    }
    setShowExpForm(true);
  }

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (planId === 'free' && groups.length >= 1) {
      setError('Free plan allows 1 friends group. Upgrade to Pro for unlimited groups.');
      return;
    }
    setBusy(true);
    try {
      const initialFriends = friendsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name }));
      const created = await createGroup({
        uid: user.uid,
        ownerName: user.name,
        ownerEmail: user.email,
        name: newName,
        description: newDesc,
        category: newCat,
        initialFriends,
      });
      setShowCreate(false);
      setNewName('');
      setNewDesc('');
      setFriendsText('');
      await onRefreshGroups();
      onSelectGroup(created.id);
    } catch {
      setError('Could not create group.');
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinGroup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const joinedId = await joinGroupByInviteCode({
        inviteCode: inviteInput,
        uid: user.uid,
        name: user.name,
        email: user.email,
      });
      setInviteInput('');
      await onRefreshGroups();
      onSelectGroup(joinedId);
    } catch (err) {
      if (err instanceof Error && err.message === 'INVITE_NOT_FOUND') {
        setError('Invite code not found. Double-check the code with your friend.');
      } else {
        setError('Could not join group. Verify the invite code and try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGroup || !memberName.trim()) return;
    setBusy(true);
    try {
      await addGroupMember(activeGroup.id, user.uid, memberName, memberEmail);
      setMemberName('');
      setMemberEmail('');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGroup) return;
    setError(null);

    if (!expTitle.trim()) {
      setError(`${t.groups.expenseName} is required.`);
      return;
    }

    if (includedMembers.length === 0) {
      setError('At least one member must be selected.');
      return;
    }

    let finalTotal = computedTotal;
    if (finalTotal <= 0) {
      setError('Please enter a valid amount greater than ₹0.');
      return;
    }

    let payers: Array<{ memberId: string; amount: number }> = [];
    if (multiPayerMode) {
      payers = members
        .map((m) => ({ memberId: m.id, amount: round2(Math.max(0, Number(payerAmounts[m.id] || 0))) }))
        .filter((p) => p.amount > 0);
      finalTotal = round2(payers.reduce((s, p) => s + p.amount, 0));
      if (finalTotal <= 0) {
        setError('Enter how much at least one member paid.');
        return;
      }
    } else {
      const chosenPayer = singlePayerId || members[0]?.id;
      if (!chosenPayer) {
        setError('Add at least one group member first.');
        return;
      }
      payers = [{ memberId: chosenPayer, amount: finalTotal }];
    }

    const existingExp = editingExpenseId
      ? expenses.find((x) => x.id === editingExpenseId)
      : undefined;
    const prevPaidMap = new Map<string, boolean>();
    if (existingExp) {
      for (const s of existingExp.shares) {
        if (s.paid) prevPaidMap.set(s.memberId, true);
      }
    }

    let dbSplitType: 'equal' | 'custom' | 'percentage' = 'equal';
    let shares: Array<{ memberId: string; amount: number; paid: boolean }> = [];

    if (formMode === 'per_person' && !multiPayerMode) {
      const perAmt = round2(Math.max(0, Number(perPersonInput || 0)));
      dbSplitType = 'equal';
      shares = includedMembers.map((m) => {
        const isPayer = payers.some((p) => p.memberId === m.id && p.amount >= perAmt - 0.01);
        return {
          memberId: m.id,
          amount: perAmt,
          paid: isPayer || Boolean(prevPaidMap.get(m.id)),
        };
      });
    } else if (formMode === 'custom') {
      dbSplitType = 'custom';
      shares = includedMembers.map((m) => {
        const amt = round2(Math.max(0, Number(shareValues[m.id] || 0)));
        const paidOnBill = payers.filter((p) => p.memberId === m.id).reduce((s, p) => s + p.amount, 0);
        return {
          memberId: m.id,
          amount: amt,
          paid: paidOnBill >= amt - 0.01 || Boolean(prevPaidMap.get(m.id)),
        };
      });
      const sum = round2(shares.reduce((s, x) => s + x.amount, 0));
      if (Math.abs(sum - finalTotal) > 1) {
        setError(
          `Custom shares (${formatCurrency(sum, language)}) must equal total (${formatCurrency(finalTotal, language)}).`
        );
        return;
      }
    } else if (formMode === 'percentage') {
      dbSplitType = 'percentage';
      const totalPct = includedMembers.reduce((s, m) => s + Math.max(0, Number(shareValues[m.id] || 0)), 0);
      if (Math.abs(totalPct - 100) > 0.5) {
        setError(`Percentages must add up to 100% (currently ${totalPct.toFixed(1)}%).`);
        return;
      }
      shares = includedMembers.map((m) => {
        const amt = round2((finalTotal * Math.max(0, Number(shareValues[m.id] || 0))) / 100);
        const paidOnBill = payers.filter((p) => p.memberId === m.id).reduce((s, p) => s + p.amount, 0);
        return {
          memberId: m.id,
          amount: amt,
          paid: paidOnBill >= amt - 0.01 || Boolean(prevPaidMap.get(m.id)),
        };
      });
    } else {
      dbSplitType = 'equal';
      const each = round2(finalTotal / includedMembers.length);
      shares = includedMembers.map((m, idx) => {
        const amt =
          idx === includedMembers.length - 1
            ? round2(finalTotal - each * (includedMembers.length - 1))
            : each;
        const paidOnBill = payers.filter((p) => p.memberId === m.id).reduce((s, p) => s + p.amount, 0);
        return {
          memberId: m.id,
          amount: amt,
          paid: paidOnBill >= amt - 0.01 || Boolean(prevPaidMap.get(m.id)),
        };
      });
    }

    const excludedMemberIds = members.filter((m) => excluded[m.id]).map((m) => m.id);

    setBusy(true);
    try {
      if (editingExpenseId) {
        await updateGroupExpense(activeGroup.id, editingExpenseId, {
          title: expTitle,
          amount: finalTotal,
          category: expCat,
          date: expDate,
          splitType: dbSplitType,
          payers,
          shares,
          excludedMemberIds,
          notes: expNotes,
        });
      } else {
        await addGroupExpense(activeGroup.id, user.uid, {
          title: expTitle,
          amount: finalTotal,
          category: expCat,
          date: expDate,
          splitType: dbSplitType,
          payers,
          shares,
          excludedMemberIds,
          notes: expNotes,
        });
      }
      setShowExpForm(false);
      resetExpenseForm();
    } catch {
      setError('Could not save group expense. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleSharePaid(exp: GroupExpenseRecord, memberId: string) {
    if (!activeGroup) return;
    setError(null);
    const updatedShares = exp.shares.map((s) =>
      s.memberId === memberId ? { ...s, paid: !s.paid } : s
    );
    try {
      await updateGroupExpenseShares(activeGroup.id, exp.id, updatedShares);
    } catch {
      setError('Could not update payment status.');
    }
  }

  async function toggleExpenseAllPaid(exp: GroupExpenseRecord) {
    if (!activeGroup) return;
    setError(null);
    const info = getExpensePendingInfo(exp);
    const targetPaid = !info.allPaid;
    const updatedShares = exp.shares.map((s) => ({
      ...s,
      paid: isSharePaidByDefault(exp, s.memberId) ? true : targetPaid,
    }));
    try {
      await updateGroupExpenseShares(activeGroup.id, exp.id, updatedShares);
    } catch {
      setError('Could not update expense payment status.');
    }
  }

  function shareWhatsApp() {
    if (!activeGroup) return;
    const lines = [
      `VoiceSpend AI — ${activeGroup.name}`,
      `${t.groups.totalGroupExpenses}: ${formatCurrency(totalSpent, language)}`,
      `${t.groups.totalPending}: ${formatCurrency(totalPending, language)}`,
      '',
      transfers.length > 0 ? `${t.groups.optimalTransfers}:` : t.groups.settledUp,
      ...transfers.map(
        (tr) => `• ${tr.fromName} → ${tr.toName}: ${formatCurrency(tr.amount, language)}`
      ),
    ];
    const url = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  }

  function exportGroupReport() {
    if (!activeGroup) return;
    exportSheetsToExcel(`voicespend-${activeGroup.name.replace(/\s+/g, '-').toLowerCase()}.xlsx`, [
      {
        name: 'Balances',
        rows: balances.map((b) => ({
          Member: b.name,
          Paid: b.paid,
          Share: b.owed,
          SettledOut: b.settledOut,
          SettledIn: b.settledIn,
          NetBalance: b.net,
        })),
      },
      {
        name: 'Expenses',
        rows: expenses.map((e) => ({
          Date: e.date,
          Title: e.title,
          Category: e.category,
          SplitType: e.splitType,
          Amount: e.amount,
          Status: getExpensePendingInfo(e).allPaid ? 'Paid' : 'Unpaid',
          Payers: e.payers
            .map((p) => `${members.find((m) => m.id === p.memberId)?.name || p.memberId}: ₹${p.amount}`)
            .join(', '),
        })),
      },
      {
        name: 'Settlements',
        rows: settlements.map((s) => ({
          From: members.find((m) => m.id === s.fromMemberId)?.name || s.fromMemberId,
          To: members.find((m) => m.id === s.toMemberId)?.name || s.toMemberId,
          Amount: s.amount,
          Status: s.status,
          Method: s.method || '',
        })),
      },
    ]);
  }

  const memberNameById = (id: string) => members.find((m) => m.id === id)?.name || 'Member';
  const categoryLabel = (cat: string) =>
    (t.categories as Record<string, string>)[cat] || cat;

  // ================= GROUP DETAILS VIEW =================
  if (activeGroup) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectGroup(null)}
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Back to groups"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {activeGroup.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeGroup.category} · {members.length} {t.groups.membersCount} · {t.groups.liveSyncLabel}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={shareWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> {t.groups.whatsappShare}
            </button>
            <button
              type="button"
              onClick={exportGroupReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {t.groups.groupReport}
            </button>
            <button
              type="button"
              onClick={openAddExpense}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" /> {t.groups.addExpense}
            </button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.groups.totalGroupExpenses}</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {formatCurrency(totalSpent, language)}
            </p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.groups.totalPending}</p>
            <p
              className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                totalPending > 0.01 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {totalPending > 0.01 ? formatCurrency(totalPending, language) : t.groups.settledUp}
            </p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.groups.inviteCodeLabel}</p>
              <p className="text-sm font-mono font-bold text-slate-900 dark:text-white mt-1">
                {activeGroup.inviteCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(activeGroup.inviteCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer shrink-0"
            >
              <Copy className="w-3.5 h-3.5" /> {copied ? t.groups.copied : t.groups.copyCode}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Add / Edit Group Expense Form */}
        {showExpForm && (
          <form
            onSubmit={handleSaveExpense}
            className="p-5 rounded-xl border border-blue-500/50 bg-white dark:bg-[#0d1528] space-y-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingExpenseId ? t.groups.editExpense : t.groups.addExpense}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowExpForm(false);
                  resetExpenseForm();
                }}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Expense Presets */}
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setExpTitle(p.label);
                    setExpCat(p.category);
                  }}
                  className="px-2.5 py-1 rounded-md text-xs border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-400 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  + {p.label}
                </button>
              ))}
            </div>

            {/* Name, Category, Date */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t.groups.expenseName}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t.groups.expenseNamePlaceholder}
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t.groups.category}
                </label>
                <select
                  value={expCat}
                  onChange={(e) => setExpCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t.categories[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t.groups.expenseDate}
                </label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            </div>

            {/* Split Mode Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.groups.splitMethod}:
              </span>
              {(
                [
                  { id: 'per_person', label: t.groups.splitPerPerson },
                  { id: 'equal', label: t.groups.splitEqual },
                  { id: 'custom', label: t.groups.splitCustom },
                  { id: 'percentage', label: t.groups.splitPercentage },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setFormMode(st.id);
                    if (st.id === 'per_person') {
                      setMultiPayerMode(false);
                      if (includedMembers.length > 0 && Number(totalInput) > 0 && !perPersonInput) {
                        setPerPersonInput(String(round2(Number(totalInput) / includedMembers.length)));
                      }
                    } else if (st.id === 'equal') {
                      if (computedTotal > 0) setTotalInput(String(computedTotal));
                    }
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    formMode === st.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Auto-Calculated Total Amount & Amount Per Person */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t.groups.amountPerPerson}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="₹10"
                  value={
                    formMode === 'per_person' && !multiPayerMode
                      ? perPersonInput
                      : includedMembers.length > 0 && computedTotal > 0
                      ? String(computedPerPerson)
                      : ''
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormMode('per_person');
                    setMultiPayerMode(false);
                    setPerPersonInput(val);
                    const num = Math.max(0, Number(val || 0));
                    if (includedMembers.length > 0) {
                      setTotalInput(String(round2(num * includedMembers.length)));
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t.groups.totalAmount}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="₹30"
                  value={
                    formMode === 'per_person' && !multiPayerMode
                      ? computedTotal > 0
                        ? String(computedTotal)
                        : ''
                      : multiPayerMode || formMode === 'custom'
                      ? computedTotal > 0
                        ? String(computedTotal)
                        : ''
                      : totalInput
                  }
                  readOnly={multiPayerMode || formMode === 'custom'}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormMode('equal');
                    setTotalInput(val);
                    const num = Math.max(0, Number(val || 0));
                    if (includedMembers.length > 0) {
                      setPerPersonInput(String(round2(num / includedMembers.length)));
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums font-semibold"
                />
              </div>
              <p className="sm:col-span-2 text-xs text-slate-500 dark:text-slate-400">
                {includedMembers.length > 0 && computedTotal > 0
                  ? `${includedMembers.length} ${t.groups.membersCount} × ${formatCurrency(computedPerPerson, language)} ≈ ${formatCurrency(computedTotal, language)}`
                  : t.groups.teaExampleHint}
              </p>
            </div>

            {/* Select Group Members */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.groups.selectMembers} ({includedMembers.length}/{members.length})
                </p>
                <button
                  type="button"
                  onClick={() => setExcluded({})}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Select all
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs ${
                      !excluded[m.id]
                        ? 'border-blue-400/60 bg-blue-50/40 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <label className="inline-flex items-center gap-2 cursor-pointer truncate">
                      <input
                        type="checkbox"
                        checked={!excluded[m.id]}
                        onChange={(e) => setExcluded({ ...excluded, [m.id]: !e.target.checked })}
                      />
                      <span className={excluded[m.id] ? 'line-through text-slate-400' : 'font-medium'}>
                        {m.name}
                      </span>
                    </label>
                    {!excluded[m.id] && (formMode === 'custom' || formMode === 'percentage') ? (
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={formMode === 'percentage' ? '%' : '₹'}
                        value={shareValues[m.id] || ''}
                        onChange={(e) => setShareValues({ ...shareValues, [m.id]: e.target.value })}
                        className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-right font-mono tabular-nums"
                      />
                    ) : !excluded[m.id] && computedPerPerson > 0 ? (
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatCurrency(computedPerPerson, language)}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            {/* Who Paid */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.groups.whoPaid}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMultiPayerMode(false)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                      !multiPayerMode
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.groups.singlePayer}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMultiPayerMode(true);
                      if (formMode === 'per_person') setFormMode('equal');
                      if (singlePayerId && computedTotal > 0 && Object.keys(payerAmounts).length === 0) {
                        setPayerAmounts({ [singlePayerId]: String(computedTotal) });
                      }
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                      multiPayerMode
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.groups.multiPayer}
                  </button>
                </div>
              </div>

              {!multiPayerMode ? (
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSinglePayerId(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        singlePayerId === m.id
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {members.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <span className="truncate font-medium">{m.name}</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="₹0"
                        value={payerAmounts[m.id] || ''}
                        onChange={(e) => setPayerAmounts({ ...payerAmounts, [m.id]: e.target.value })}
                        className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-right font-mono tabular-nums"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>

            <input
              type="text"
              placeholder={t.common.notes}
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {busy ? t.common.loading : t.common.save}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExpForm(false);
                  resetExpenseForm();
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
              >
                {t.common.cancel}
              </button>
            </div>
          </form>
        )}

        {detailLoading ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Optimal Transfers + Member Balances */}
            <div className="lg:col-span-5 space-y-5">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  {t.groups.optimalTransfers}
                </h2>
                {transfers.length === 0 ? (
                  <p className="text-sm text-emerald-600 dark:text-emerald-400">{t.groups.settledUp}</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {transfers.map((tr, i) => (
                      <div key={i} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white">{tr.fromName}</span>
                          <span className="text-slate-500"> → </span>
                          <span className="font-semibold text-slate-900 dark:text-white">{tr.toName}</span>
                          <p className="font-mono tabular-nums font-bold text-blue-600 dark:text-blue-400">
                            {formatCurrency(tr.amount, language)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await recordSettlement(activeGroup.id, user.uid, {
                                fromMemberId: tr.fromMemberId,
                                toMemberId: tr.toMemberId,
                                amount: tr.amount,
                                status: 'confirmed',
                                method: 'UPI',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> {t.groups.markPaid}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await recordSettlement(activeGroup.id, user.uid, {
                                fromMemberId: tr.fromMemberId,
                                toMemberId: tr.toMemberId,
                                amount: tr.amount,
                                status: 'pending',
                                method: 'UPI',
                              });
                            }}
                            className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {t.groups.recordPending}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  {t.groups.memberBalances}
                </h2>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {balances.map((b) => (
                    <div key={b.memberId} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{b.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {t.groups.contribution}: {formatCurrency(b.paid, language)} · {t.groups.share}:{' '}
                          {formatCurrency(b.owed, language)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`font-mono tabular-nums font-semibold block ${
                            b.net > 0.01
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : b.net < -0.01
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {b.net > 0.01
                            ? `+${formatCurrency(b.net, language)}`
                            : formatCurrency(b.net, language)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {b.net > 0.01
                            ? t.groups.toReceive
                            : b.net < -0.01
                            ? t.groups.toPay
                            : t.groups.settledUp}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={handleAddMember}
                  className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap sm:flex-nowrap gap-2"
                >
                  <input
                    type="text"
                    required
                    placeholder={t.groups.addMemberPlaceholder}
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <input
                    type="email"
                    placeholder={t.groups.emailOptional}
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    {t.common.add}
                  </button>
                </form>
              </div>
            </div>

            {/* Right: Expense Transaction History + Settlement History */}
            <div className="lg:col-span-7 space-y-5">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t.groups.transactionHistory} ({expenses.length})
                  </h2>
                  <button
                    type="button"
                    onClick={openAddExpense}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t.groups.addExpense}
                  </button>
                </div>

                {expenses.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">{t.groups.noExpensesYet}</p>
                ) : (
                  <div className="space-y-3">
                    {expenses.map((exp) => {
                      const pendingInfo = getExpensePendingInfo(exp);
                      return (
                        <div
                          key={exp.id}
                          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                  {exp.title}
                                </p>
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    pendingInfo.allPaid
                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                  }`}
                                >
                                  {pendingInfo.allPaid ? (
                                    <>
                                      <Check className="w-3 h-3" /> {t.groups.allPaid}
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="w-3 h-3" /> {t.groups.unpaid}:{' '}
                                      {formatCurrency(pendingInfo.pendingAmount, language)}
                                    </>
                                  )}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {formatDateLocalized(exp.date, language)} · {categoryLabel(exp.category)} ·{' '}
                                {exp.splitType}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                {t.groups.paidBy}:{' '}
                                <span className="font-medium">
                                  {exp.payers
                                    .map(
                                      (p) =>
                                        `${memberNameById(p.memberId)} (${formatCurrency(p.amount, language)})`
                                    )
                                    .join(', ')}
                                </span>
                              </p>
                            </div>

                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white text-sm">
                                {formatCurrency(exp.amount, language)}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditExpense(exp)}
                                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 hover:border-blue-400 cursor-pointer"
                                  aria-label={t.groups.editExpense}
                                  title={t.groups.editExpense}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                {pendingDeleteId === exp.id ? (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await deleteGroupExpense(activeGroup.id, exp.id);
                                      setPendingDeleteId(null);
                                    }}
                                    className="px-2 py-1 rounded-md bg-red-600 text-white text-[10px] font-semibold cursor-pointer"
                                  >
                                    {t.groups.confirmDelete}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(exp.id)}
                                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-400 cursor-pointer"
                                    aria-label={t.groups.deleteExpense}
                                    title={t.groups.deleteExpense}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Per-member Share Paid / Unpaid Toggles */}
                          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {exp.shares.map((s) => {
                                const isPayerShare = isSharePaidByDefault(exp, s.memberId);
                                const isPaid = isPayerShare || Boolean(s.paid);
                                return (
                                  <button
                                    key={s.memberId}
                                    type="button"
                                    disabled={isPayerShare}
                                    onClick={() => void toggleSharePaid(exp, s.memberId)}
                                    title={
                                      isPayerShare
                                        ? `${memberNameById(s.memberId)} (${t.groups.paid})`
                                        : isPaid
                                        ? t.groups.markUnpaid
                                        : t.groups.markPaid
                                    }
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                                      isPaid
                                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                        : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:border-emerald-500'
                                    } ${isPayerShare ? 'cursor-default opacity-90' : 'cursor-pointer'}`}
                                  >
                                    <span>{memberNameById(s.memberId)}</span>
                                    <span className="font-mono tabular-nums">
                                      {formatCurrency(s.amount, language)}
                                    </span>
                                    <span>· {isPaid ? t.groups.paid : t.groups.unpaid}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {exp.shares.some((s) => !isSharePaidByDefault(exp, s.memberId)) && (
                              <button
                                type="button"
                                onClick={() => void toggleExpenseAllPaid(exp)}
                                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer shrink-0"
                              >
                                {pendingInfo.allPaid ? t.groups.markUnpaid : t.groups.markPaid}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  {t.groups.settlementHistory}
                </h2>
                {settlements.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">{t.groups.noSettlementsYet}</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {settlements.map((s) => (
                      <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {memberNameById(s.fromMemberId)} → {memberNameById(s.toMemberId)}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {formatCurrency(s.amount, language)} ·{' '}
                            {s.status === 'confirmed' ? t.groups.paid : t.groups.unpaid}
                          </p>
                        </div>
                        {s.status === 'pending' ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await confirmSettlement(activeGroup.id, s.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> {t.groups.confirmPaid}
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            {t.groups.paid}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= GROUPS DIRECTORY VIEW =================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.groups}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {groups.length} group{groups.length === 1 ? '' : 's'}
            {planId === 'free' ? ' · Free plan limit: 1 group' : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> {t.groups.createGroup}
        </button>
      </div>

      {/* Join by invite code */}
      <form
        onSubmit={handleJoinGroup}
        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          required
          placeholder={t.groups.inviteInputPlaceholder}
          value={inviteInput}
          onChange={(e) => setInviteInput(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono uppercase"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold cursor-pointer"
        >
          {t.groups.joinGroup}
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
          <span>{error}</span>
          {error.includes('Upgrade') && (
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="px-3 py-1 rounded bg-blue-600 text-white font-semibold cursor-pointer"
            >
              {t.common.upgradeToPro}
            </button>
          )}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateGroup}
          className="p-5 rounded-xl border border-blue-500/40 bg-white dark:bg-[#0d1528] space-y-3"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">{t.groups.createGroup}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Group name (e.g. Goa Trip)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as GroupRecord['category'])}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="trip">Trip</option>
              <option value="college">College</option>
              <option value="family">Family</option>
              <option value="roommates">Roommates</option>
              <option value="other">Other</option>
            </select>
          </div>
          <input
            type="text"
            placeholder="Friends names (comma separated, e.g. Rohan, Amit, Priya)"
            value={friendsText}
            onChange={(e) => setFriendsText(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            placeholder="Short description (optional)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? t.common.loading : t.groups.createGroup}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
            >
              {t.common.cancel}
            </button>
          </div>
        </form>
      )}

      {groups.length === 0 ? (
        <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] text-center">
          <Users className="w-8 h-8 mx-auto mb-3 text-slate-400" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No friends groups yet. Create a trip, college, or family group to split bills.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((g) => (
            <div
              key={g.id}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{g.name}</h3>
                  {g.ownerId === user.uid && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteGroup(g.id);
                        await onRefreshGroups();
                      }}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      aria-label="Delete group"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 capitalize">
                  {g.category} · {g.memberIds.length} account{g.memberIds.length === 1 ? '' : 's'}
                </p>
                {g.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">{g.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectGroup(g.id)}
                  className="flex-1 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {t.groups.openGroupDetails}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectGroup(g.id);
                    openAddExpense();
                  }}
                  className="px-3 py-2 rounded-lg border border-blue-600/40 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-xs font-semibold cursor-pointer shrink-0"
                  title={t.groups.addExpense}
                >
                  + {t.groups.addExpense}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
