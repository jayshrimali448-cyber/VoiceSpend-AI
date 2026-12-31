import type { GroupExpenseRecord, GroupMemberRecord, SettlementRecord } from '../types';

export interface MemberBalance {
  memberId: string;
  name: string;
  paid: number;        // Total paid upfront on bills
  owed: number;        // Total share across bills
  settledOut: number;  // Total paid back via marked-paid shares + confirmed settlements
  settledIn: number;   // Total received back via marked-paid shares + confirmed settlements
  net: number;         // positive => others owe this person, negative => this person owes others
}

export interface SettlementTransfer {
  fromMemberId: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  amount: number;
}

export function isSharePaidByDefault(expense: GroupExpenseRecord, memberId: string): boolean {
  const paidAmt = (expense.payers || [])
    .filter((p) => p.memberId === memberId)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const shareAmt = (expense.shares || [])
    .filter((s) => s.memberId === memberId)
    .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  return paidAmt >= shareAmt - 0.01 && shareAmt > 0;
}

export function getExpensePendingInfo(expense: GroupExpenseRecord): {
  paidCount: number;
  totalCount: number;
  pendingAmount: number;
  allPaid: boolean;
} {
  const shares = expense.shares || [];
  let paidCount = 0;
  let pendingAmount = 0;
  for (const share of shares) {
    const paidByPayer = (expense.payers || [])
      .filter((p) => p.memberId === share.memberId)
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const owedBeyond = round2(Math.max(0, (Number(share.amount) || 0) - paidByPayer));
    const settled = owedBeyond <= 0.01 || Boolean(share.paid);
    if (settled) {
      paidCount += 1;
    } else {
      pendingAmount += owedBeyond;
    }
  }
  return {
    paidCount,
    totalCount: shares.length,
    pendingAmount: round2(pendingAmount),
    allPaid: shares.length > 0 && pendingAmount <= 0.01,
  };
}

export function computeGroupBalances(
  members: GroupMemberRecord[],
  expenses: GroupExpenseRecord[],
  settlements: SettlementRecord[]
): {
  totalSpent: number;
  totalPending: number;
  balances: MemberBalance[];
  transfers: SettlementTransfer[];
} {
  const map = new Map<string, MemberBalance>();
  for (const m of members) {
    map.set(m.id, {
      memberId: m.id,
      name: m.name,
      paid: 0,
      owed: 0,
      settledOut: 0,
      settledIn: 0,
      net: 0,
    });
  }

  let totalSpent = 0;
  for (const exp of expenses) {
    totalSpent += Number(exp.amount) || 0;
    const expNet = new Map<string, number>();

    for (const payer of exp.payers || []) {
      const amt = Number(payer.amount) || 0;
      const entry = map.get(payer.memberId);
      if (entry) entry.paid += amt;
      expNet.set(payer.memberId, (expNet.get(payer.memberId) || 0) + amt);
    }

    for (const share of exp.shares || []) {
      const amt = Number(share.amount) || 0;
      const entry = map.get(share.memberId);
      if (entry) entry.owed += amt;
      expNet.set(share.memberId, (expNet.get(share.memberId) || 0) - amt);
    }

    // Apply per-expense Paid markings for non-payer members (prevents double-counting payer's own share)
    const expCreditors: Array<{ memberId: string; amount: number }> = [];
    let totalExpCredit = 0;
    expNet.forEach((val, memberId) => {
      if (val > 0.01) {
        expCreditors.push({ memberId, amount: val });
        totalExpCredit += val;
      }
    });

    if (totalExpCredit > 0.01) {
      for (const share of exp.shares || []) {
        if (!share.paid) continue;
        const paidOnBill = (exp.payers || [])
          .filter((p) => p.memberId === share.memberId)
          .reduce((s, p) => s + (Number(p.amount) || 0), 0);
        const owedBeyondPaid = round2(Math.max(0, (Number(share.amount) || 0) - paidOnBill));
        if (owedBeyondPaid <= 0.01) continue;

        const debtorEntry = map.get(share.memberId);
        if (debtorEntry) debtorEntry.settledOut += owedBeyondPaid;

        for (const cred of expCreditors) {
          const credEntry = map.get(cred.memberId);
          if (credEntry) {
            credEntry.settledIn += owedBeyondPaid * (cred.amount / totalExpCredit);
          }
        }
      }
    }
  }

  // Only CONFIRMED settlements adjust live owed balances
  for (const s of settlements) {
    if (s.status !== 'confirmed') continue;
    const from = map.get(s.fromMemberId);
    const to = map.get(s.toMemberId);
    if (from) from.settledOut += Number(s.amount) || 0;
    if (to) to.settledIn += Number(s.amount) || 0;
  }

  const balances = Array.from(map.values()).map((b) => ({
    ...b,
    paid: round2(b.paid),
    owed: round2(b.owed),
    settledOut: round2(b.settledOut),
    settledIn: round2(b.settledIn),
    net: round2(b.paid - b.owed + b.settledOut - b.settledIn),
  }));

  // Greedy minimum-cash-flow settlement algorithm
  const debtors = balances
    .filter((b) => b.net < -0.01)
    .map((b) => ({ id: b.memberId, name: b.name, amount: Math.abs(b.net) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.net > 0.01)
    .map((b) => ({ id: b.memberId, name: b.name, amount: b.net }))
    .sort((a, b) => b.amount - a.amount);

  const totalPending = round2(debtors.reduce((s, d) => s + d.amount, 0));

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const payAmt = round2(Math.min(debtors[i].amount, creditors[j].amount));
    if (payAmt >= 0.5) {
      transfers.push({
        fromMemberId: debtors[i].id,
        fromName: debtors[i].name,
        toMemberId: creditors[j].id,
        toName: creditors[j].name,
        amount: payAmt,
      });
    }
    debtors[i].amount = round2(debtors[i].amount - payAmt);
    creditors[j].amount = round2(creditors[j].amount - payAmt);
    if (debtors[i].amount < 0.01) i += 1;
    if (creditors[j].amount < 0.01) j += 1;
  }

  return { totalSpent: round2(totalSpent), totalPending, balances, transfers };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
