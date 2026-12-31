import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { formatCurrency } from '../i18n';
import type { Language, PaymentLogRecord, PlanId } from '../types';

interface Overview {
  totalUsers: number;
  activeSubscribers: number;
  freeUsers: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
  totalRevenue: number;
  totalPayments: number;
  failedPayments: number;
  openTickets: number;
  planBreakdown: Record<PlanId, number>;
}

interface AdminUserRow {
  uid: string;
  email: string;
  name: string;
  planId: PlanId;
  effectivePlan: PlanId;
  status: string;
  suspended: boolean;
  expiresAt: string | null;
  lastSeenAt: string;
}

interface TicketRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export function AdminView({ language }: { language: Language }) {
  const [tab, setTab] = useState<'overview' | 'users' | 'payments' | 'tickets'>('overview');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [payments, setPayments] = useState<PaymentLogRecord[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    setError(null);
    try {
      const [ov, us, py, tk] = await Promise.all([
        apiRequest<Overview>('/api/admin/overview'),
        apiRequest<{ users: AdminUserRow[] }>('/api/admin/users'),
        apiRequest<{ payments: PaymentLogRecord[] }>('/api/admin/payments'),
        apiRequest<{ tickets: TicketRow[] }>('/api/admin/tickets'),
      ]);
      setOverview(ov);
      setUsers(us.users);
      setPayments(py.payments);
      setTickets(tk.tickets);
    } catch {
      setError('Admin access denied or server unavailable.');
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  if (error) {
    return (
      <div className="p-6 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Admin Panel</h1>
          <p className="text-xs text-slate-500 mt-1">Server-verified revenue, subscriber, payment, and support metrics.</p>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {(['overview', 'users', 'payments', 'tickets'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                tab === t ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && overview && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
              <p className="text-xs text-slate-500">Total Users</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{overview.totalUsers}</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
              <p className="text-xs text-slate-500">Active Subscribers</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-600">{overview.activeSubscribers}</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
              <p className="text-xs text-slate-500">Monthly Revenue</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-600">
                {formatCurrency(overview.monthlyRevenue, language)}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
              <p className="text-xs text-slate-500">Yearly Revenue</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums">
                {formatCurrency(overview.yearlyRevenue, language)}
              </p>
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Free Plan</p>
              <p className="font-mono font-bold text-lg">{overview.planBreakdown.free}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pro Monthly</p>
              <p className="font-mono font-bold text-lg">{overview.planBreakdown.pro_monthly}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pro Quarterly</p>
              <p className="font-mono font-bold text-lg">{overview.planBreakdown.pro_quarterly}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pro Yearly</p>
              <p className="font-mono font-bold text-lg">{overview.planBreakdown.pro_yearly}</p>
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] flex flex-wrap gap-8 text-sm">
            <div>Payment failures: <strong className="text-red-600 font-mono">{overview.failedPayments}</strong></div>
            <div>Open support tickets: <strong className="font-mono">{overview.openTickets}</strong></div>
            <div>Free users: <strong className="font-mono">{overview.freeUsers}</strong></div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 text-right font-medium">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 px-4">
                    <p className="font-medium">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={u.effectivePlan}
                      onChange={async (e) => {
                        await apiRequest(`/api/admin/users/${u.uid}`, {
                          method: 'PATCH',
                          body: { planId: e.target.value },
                        });
                        await loadAll();
                      }}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      <option value="free">Free</option>
                      <option value="pro_monthly">Pro Monthly</option>
                      <option value="pro_quarterly">Pro Quarterly</option>
                      <option value="pro_yearly">Pro Yearly</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-xs">{u.suspended ? 'Suspended' : u.status}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/users/${u.uid}`, {
                          method: 'PATCH',
                          body: { suspended: !u.suspended },
                        });
                        await loadAll();
                      }}
                      className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      {u.suspended ? 'Restore' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payments' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {payments.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-slate-500">No payments logged yet.</td></tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 text-xs tabular-nums">{p.createdAt.slice(0, 10)}</td>
                    <td className="py-3 px-4 text-xs">{p.email}</td>
                    <td className="py-3 px-4 text-xs capitalize">{p.planId.replace('_', ' ')}</td>
                    <td className={`py-3 px-4 text-xs font-semibold ${p.status === 'captured' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {p.status} {p.errorReason ? `(${p.errorReason})` : ''}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatCurrency(p.amount, language)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <p className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] text-center text-sm text-slate-500">
              No support requests yet.
            </p>
          ) : (
            tickets.map((tk) => (
              <div key={tk.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{tk.subject}</p>
                    <p className="text-xs text-slate-500">{tk.name} · {tk.email} · {tk.createdAt.slice(0, 10)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/tickets/${tk.id}`, {
                        method: 'PATCH',
                        body: { status: tk.status === 'open' ? 'resolved' : 'open' },
                      });
                      await loadAll();
                    }}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      tk.status === 'open' ? 'bg-blue-600 text-white' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {tk.status === 'open' ? 'Mark Resolved' : 'Resolved'}
                  </button>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{tk.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
