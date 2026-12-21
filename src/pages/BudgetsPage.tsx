import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  TrendingUp,
  User,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import type { BudgetExpense, BudgetLine } from '../types/crm';

type Health = 'On track' | 'Watch' | 'Over budget';
type BudgetDialog = { mode: 'add' } | { mode: 'edit'; budget: BudgetLine } | null;

interface BudgetFormState {
  department: string;
  owner: string;
  quarter: string;
  allocated: string;
}

interface ExpenseFormState {
  amount: string;
  note: string;
}

const EMPTY_BUDGET_FORM: BudgetFormState = {
  department: '',
  owner: '',
  quarter: '',
  allocated: '10000',
};
const EMPTY_EXPENSE_FORM: ExpenseFormState = { amount: '500', note: '' };

const money = (value: number) => `$${value.toLocaleString()}`;
const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

const currentQuarter = () => {
  const now = new Date();
  return `Q${Math.floor(now.getMonth() / 3) + 1} ${now.getFullYear()}`;
};

const quarterOptions = (quarters: string[]) => {
  const now = new Date();
  const options: string[] = [];
  let quarter = Math.floor(now.getMonth() / 3) + 1;
  let year = now.getFullYear();
  for (let index = -2; index <= 4; index += 1) {
    let q = quarter + index;
    let y = year;
    while (q > 4) { q -= 4; y += 1; }
    while (q < 1) { q += 4; y -= 1; }
    options.push(`Q${q} ${y}`);
  }
  return Array.from(new Set([...options, ...quarters, ...(quarters.length ? [] : [currentQuarter()])]));
};

const healthOf = (budget: BudgetLine): Health => {
  const used = percent(budget.spent, budget.allocated);
  if (used > 100) return 'Over budget';
  if (used >= 75) return 'Watch';
  return 'On track';
};

const HEALTH_TONE: Record<Health, { chip: string; bar: string; color: string }> = {
  'On track': { chip: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300', bar: 'bg-[#2F4F3E]', color: '#2F4F3E' },
  Watch: { chip: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300', bar: 'bg-[#C8A96A]', color: '#C8A96A' },
  'Over budget': { chip: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300', bar: 'bg-rose-500', color: '#E11D48' },
};

const Field: React.FC<{
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, htmlFor, required, error, hint, children }) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">
      {label}
      {required && <span className="ml-0.5 text-[#C0695B]">*</span>}
    </label>
    {children}
    {error ? (
      <p className="mt-1 text-[11px] font-medium text-[#C0695B]">{error}</p>
    ) : hint ? (
      <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{hint}</p>
    ) : null}
  </div>
);

const inputClass = (hasError?: boolean) =>
  `w-full appearance-none rounded-xl border bg-[#FAFBF9] px-3 py-2.5 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F] ${
    hasError
      ? 'border-[#C0695B] focus:border-[#C0695B] focus:ring-[#C0695B]/15'
      : 'border-[#DCE3DC] focus:border-[#2F4F3E] focus:ring-[#2F4F3E]/15 dark:border-[#283D32]'
  }`;

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-center gap-3">
    <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[#5A7D6A] dark:text-[#9BB7A6]">{children}</span>
    <span className="h-px flex-1 bg-[#EEF2EE] dark:bg-[#283D32]" />
  </div>
);

const Modal: React.FC<{
  title: string;
  description: string;
  icon: LucideIcon;
  saveLabel: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
}> = ({ title, description, icon: Icon, saveLabel, onClose, onSubmit, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14231B]/70 p-4 backdrop-blur-sm"
    onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
  >
    <form
      noValidate
      onSubmit={onSubmit}
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
      className="relative my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]"
    >
      <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><Icon className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h3 id="budget-modal-title" className="font-display text-lg font-bold leading-tight text-[#1D2D24] dark:text-white">{title}</h3>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{description}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#768A7E] transition hover:bg-[#E9EFEA] hover:text-[#1D2D24] dark:hover:bg-[#21342A] dark:hover:text-white"><X className="h-4 w-4" /></button>
      </div>
      <div className="space-y-4 px-6 py-5">{children}</div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
        <button type="button" onClick={onClose} className="rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC]">Cancel</button>
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]"><Check className="h-3.5 w-3.5" /> {saveLabel}</button>
      </div>
    </form>
  </div>
);

const KpiCard: React.FC<{ icon: LucideIcon; label: string; value: string; caption: string }> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>
      <TrendingUp className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const SpendChart: React.FC<{ data: BudgetLine[] }> = ({ data }) => {
  const W = 620;
  const H = 240;
  const left = 16;
  const right = 10;
  const top = 20;
  const bottom = 44;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const max = Math.max(1, ...data.flatMap((budget) => [budget.allocated, budget.spent]));
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.min(26, slot * 0.28);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-60 w-full" role="img" aria-label="Allocated versus spent by department">
        {[0, 0.5, 1].map((tick) => {
          const gy = top + plotH - tick * plotH;
          return (
            <g key={tick}>
              <line x1={left} y1={gy} x2={W - right} y2={gy} className="stroke-[#EEF2EE] dark:stroke-[#283D32]" strokeWidth={1} strokeDasharray={tick === 0 ? undefined : '4 4'} />
              <text x={left} y={gy - 4} className="fill-[#9AAEA1] text-[9px]">{money(Math.round(max * tick))}</text>
            </g>
          );
        })}
        {data.map((budget, index) => {
          const center = left + index * slot + slot / 2;
          const allocatedH = (budget.allocated / max) * plotH;
          const spentH = (budget.spent / max) * plotH;
          return (
            <g key={budget.id}>
              <rect x={center - barW - 2} y={top + plotH - allocatedH} width={barW} height={Math.max(2, allocatedH)} rx={4} fill="#C8D9CC" className="dark:fill-[#395D49]">
                <title>{`${budget.department} allocated: ${money(budget.allocated)}`}</title>
              </rect>
              <rect x={center + 2} y={top + plotH - spentH} width={barW} height={Math.max(2, spentH)} rx={4} fill={HEALTH_TONE[healthOf(budget)].color} opacity={0.9}>
                <title>{`${budget.department} spent: ${money(budget.spent)}`}</title>
              </rect>
              <text x={center} y={H - 22} textAnchor="middle" className="fill-[#4D6256] text-[9px] font-medium dark:fill-[#B4C7BC]">{budget.department.length > 12 ? `${budget.department.slice(0, 11)}…` : budget.department}</text>
              <text x={center} y={H - 8} textAnchor="middle" className="fill-[#9AAEA1] text-[9px]">{percent(budget.spent, budget.allocated)}%</text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#C8D9CC] dark:bg-[#395D49]" /> Allocated</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#2F4F3E]" /> Spent</span>
      </div>
    </div>
  );
};

const UtilizationGauge: React.FC<{ value: number }> = ({ value }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="flex items-center gap-5">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 140 140" className="h-32 w-32 -rotate-90" role="img" aria-label="Budget utilization">
          <circle cx={70} cy={70} r={radius} fill="none" strokeWidth={12} className="stroke-[#E9EFEA] dark:stroke-[#21342A]" />
          <circle cx={70} cy={70} r={radius} fill="none" stroke="#2F4F3E" strokeWidth={12} strokeLinecap="round" strokeDasharray={`${Math.min(100, value) / 100 * circumference} ${circumference}`} />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-[#1D2D24] dark:text-white">{value}%</span>
          <span className="text-[9px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Utilized</span>
        </div>
      </div>
      <div className="text-xs text-[#5E7366] dark:text-[#9BB7A6]">
        <p className="leading-relaxed">Share of the total allocation that has already been spent across every department.</p>
        <p className="mt-2 font-semibold text-[#2F4F3E] dark:text-[#C8DBD0]">Keep an eye on buckets above 75%.</p>
      </div>
    </div>
  );
};

export const BudgetsPage: React.FC = () => {
  const {
    budgets,
    budgetExpenses,
    addBudgetLine,
    updateBudgetLine,
    removeBudgetLine,
    addBudgetExpense,
  } = useCrm();

  const [quarterFilter, setQuarterFilter] = useState('All');
  const [healthFilter, setHealthFilter] = useState<'All' | Health>('All');
  const [dialog, setDialog] = useState<BudgetDialog>(null);
  const [budgetForm, setBudgetForm] = useState<BudgetFormState>({ ...EMPTY_BUDGET_FORM, quarter: currentQuarter() });
  const [budgetErrors, setBudgetErrors] = useState<Record<string, string>>({});
  const [expenseBudget, setExpenseBudget] = useState<BudgetLine | null>(null);
  const [expenseForm, setExpenseForm] = useState<ExpenseFormState>(EMPTY_EXPENSE_FORM);
  const [expenseErrors, setExpenseErrors] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<string | null>(null);

  const totalAllocated = budgets.reduce((sum, budget) => sum + budget.allocated, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const utilization = percent(totalSpent, totalAllocated);
  const overBudgetCount = budgets.filter((budget) => healthOf(budget) === 'Over budget').length;

  const quarters = Array.from(new Set(budgets.map((budget) => budget.quarter)));
  const visible = budgets.filter((budget) => {
    const quarterMatch = quarterFilter === 'All' || budget.quarter === quarterFilter;
    const healthMatch = healthFilter === 'All' || healthOf(budget) === healthFilter;
    return quarterMatch && healthMatch;
  });
  const chartData = [...budgets].sort((a, b) => b.allocated - a.allocated).slice(0, 6);
  const quarterSummary = quarters.map((quarter) => {
    const rows = budgets.filter((budget) => budget.quarter === quarter);
    return {
      quarter,
      allocated: rows.reduce((sum, budget) => sum + budget.allocated, 0),
      spent: rows.reduce((sum, budget) => sum + budget.spent, 0),
      count: rows.length,
    };
  });
  const expensesFor = (budgetId: string) =>
    budgetExpenses
      .filter((expense) => expense.budgetId === budgetId)
      .sort((a, b) => b.date.localeCompare(a.date));

  const formActive = Boolean(dialog || expenseBudget);
  useEffect(() => {
    if (!formActive) return;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') closeAll(); };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [formActive]);

  const closeAll = () => {
    setDialog(null);
    setExpenseBudget(null);
    setBudgetErrors({});
    setExpenseErrors({});
  };

  const openAdd = () => {
    setBudgetForm({ ...EMPTY_BUDGET_FORM, quarter: currentQuarter() });
    setBudgetErrors({});
    setExpenseBudget(null);
    setDialog({ mode: 'add' });
  };

  const openEdit = (budget: BudgetLine) => {
    setBudgetForm({
      department: budget.department,
      owner: budget.owner,
      quarter: budget.quarter,
      allocated: String(budget.allocated),
    });
    setBudgetErrors({});
    setExpenseBudget(null);
    setDialog({ mode: 'edit', budget });
  };

  const openExpense = (budget: BudgetLine) => {
    setExpenseForm(EMPTY_EXPENSE_FORM);
    setExpenseErrors({});
    setDialog(null);
    setExpenseBudget(budget);
  };

  const patchBudgetForm = (patch: Partial<BudgetFormState>) => {
    setBudgetForm((current) => ({ ...current, ...patch }));
    setBudgetErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const patchExpenseForm = (patch: Partial<ExpenseFormState>) => {
    setExpenseForm((current) => ({ ...current, ...patch }));
    setExpenseErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!budgetForm.department.trim()) nextErrors.department = 'This field is required.';
    if (!budgetForm.quarter.trim()) nextErrors.quarter = 'Choose a quarter.';
    const amount = Number(budgetForm.allocated);
    if (!amount || amount <= 0) nextErrors.allocated = 'Enter an amount above zero.';
    setBudgetErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (dialog?.mode === 'edit') {
      updateBudgetLine(dialog.budget.id, {
        department: budgetForm.department.trim(),
        owner: budgetForm.owner.trim() || 'Admin',
        quarter: budgetForm.quarter,
        allocated: amount,
      });
    } else {
      addBudgetLine({
        department: budgetForm.department.trim(),
        owner: budgetForm.owner.trim() || 'Admin',
        quarter: budgetForm.quarter,
        allocated: amount,
        spent: 0,
      });
    }
    closeAll();
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseBudget) return;
    const amount = Number(expenseForm.amount);
    const nextErrors: Record<string, string> = {};
    if (!amount || amount <= 0) nextErrors.amount = 'Enter an amount above zero.';
    setExpenseErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    addBudgetExpense(expenseBudget.id, { amount, note: expenseForm.note.trim() || 'Department expense' });
    setExpanded(expenseBudget.id);
    closeAll();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><Wallet className="h-5 w-5" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Budgets</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Finance</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Plan departmental allocations, log expenses, and keep spend in check.</p>
          </div>
        </div>
        <button type="button" onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]">
          <Plus className="h-4 w-4" /> Add budget
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Wallet} label="Total allocated" value={money(totalAllocated)} caption={`${budgets.length} budget lines`} />
        <KpiCard icon={ReceiptText} label="Total spent" value={money(totalSpent)} caption="Across all departments" />
        <KpiCard icon={TrendingUp} label="Remaining runway" value={money(totalAllocated - totalSpent)} caption="Available to allocate" />
        <KpiCard icon={CircleAlert} label="Utilization" value={`${utilization}%`} caption={`${overBudgetCount} over budget`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 lg:col-span-2 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Allocated vs spent</h3>
              <p className="mt-0.5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">Top {chartData.length} departments by allocation</p>
            </div>
          </div>
          {chartData.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] py-10 text-center text-xs text-[#768A7E] dark:border-[#283D32]">Add a budget line to see the comparison.</p>
          ) : <SpendChart data={chartData} />}
        </div>
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Workspace utilization</h3>
          <p className="mt-0.5 mb-5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">Overall budget health</p>
          <UtilizationGauge value={utilization} />
        </div>
      </div>

      {quarterSummary.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quarterSummary.map((row) => (
            <button
              key={row.quarter}
              type="button"
              onClick={() => setQuarterFilter(row.quarter)}
              className="rounded-2xl border border-[#DCE3DC] bg-white p-4 text-left transition hover:border-[#9BB7A6] dark:border-[#283D32] dark:bg-[#18261F]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#4D6256] dark:text-[#B4C7BC]"><CalendarDays className="h-3.5 w-3.5 text-[#5A7D6A]" /> {row.quarter}</span>
                <span className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{row.count} lines</span>
              </div>
              <p className="mt-2 font-display text-lg font-bold text-[#1D2D24] dark:text-white">{money(row.spent)} <span className="text-xs font-medium text-[#9AAEA1]">/ {money(row.allocated)}</span></p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]">
                <div className="h-full rounded-full bg-[#2F4F3E]" style={{ width: `${percent(row.spent, row.allocated)}%` }} />
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Quarter</span>
          {['All', ...quarters].map((quarter) => (
            <button key={quarter} type="button" onClick={() => setQuarterFilter(quarter)} className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${quarterFilter === quarter ? 'bg-[#2F4F3E] text-white' : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]'}`}>{quarter}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Health</span>
          {(['All', 'On track', 'Watch', 'Over budget'] as const).map((health) => (
            <button key={health} type="button" onClick={() => setHealthFilter(health)} className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${healthFilter === health ? 'bg-[#2F4F3E] text-white' : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]'}`}>{health}</button>
          ))}
        </div>
        <p className="text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Showing {visible.length} of {budgets.length}</p>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE3DC] bg-white px-6 py-12 text-center dark:border-[#283D32] dark:bg-[#18261F]">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E9EFEA] text-[#5A7D6A] dark:bg-[#21342A] dark:text-[#9BB7A6]"><Wallet className="h-5 w-5" /></span>
          <h4 className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">{budgets.length === 0 ? 'No budget lines yet' : 'No matching budgets'}</h4>
          <p className="mt-1 max-w-sm text-xs text-[#5E7366] dark:text-[#9BB7A6]">{budgets.length === 0 ? 'Create your first allocation to start tracking departmental spend.' : 'Try a different quarter or health filter.'}</p>
          <button type="button" onClick={openAdd} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add budget</button>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((budget) => {
            const used = percent(budget.spent, budget.allocated);
            const health = healthOf(budget);
            const remaining = budget.allocated - budget.spent;
            const isExpanded = expanded === budget.id;
            const expenses = expensesFor(budget.id);
            return (
              <div key={budget.id} className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Wallet className="h-5 w-5" /></span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{budget.department}</h3>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${HEALTH_TONE[health].chip}`}>{health}</span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]"><span className="inline-flex items-center gap-1"><User className="h-3 w-3" /> {budget.owner}</span><span>·</span><span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {budget.quarter}</span></p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#1D2D24] dark:text-white">{money(budget.spent)} <span className="font-medium text-[#9AAEA1]">/ {money(budget.allocated)}</span></p>
                      <p className={`text-[11px] font-semibold ${remaining < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[#2F4F3E] dark:text-[#C8DBD0]'}`}>{remaining < 0 ? `${money(Math.abs(remaining))} over` : `${money(remaining)} left`}</p>
                    </div>
                    <button type="button" onClick={() => openExpense(budget)} className="rounded-lg bg-[#2F4F3E] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#253F31]">Log expense</button>
                    <button type="button" onClick={() => openEdit(budget)} title="Edit budget" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => removeBudgetLine(budget.id)} title="Delete budget" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32] dark:hover:bg-rose-500/10"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]">
                    <div className={`h-full rounded-full ${HEALTH_TONE[health].bar}`} style={{ width: `${Math.min(100, used)}%` }} />
                  </div>
                  <span className="w-10 shrink-0 text-right text-[11px] font-bold text-[#4D6256] dark:text-[#B4C7BC]">{used}%</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={() => setExpanded(isExpanded ? null : budget.id)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5A7D6A] hover:underline dark:text-[#9BB7A6]">
                    <ChevronRight className={`h-3.5 w-3.5 transition ${isExpanded ? 'rotate-90' : ''}`} /> {expenses.length} logged expense{expenses.length === 1 ? '' : 's'}
                  </button>
                  {health !== 'On track' && <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400"><CircleAlert className="h-3 w-3" /> Review this allocation</span>}
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-2 border-t border-[#EEF2EE] pt-3 dark:border-[#283D32]">
                    {expenses.length === 0 ? (
                      <p className="text-center text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">No expenses logged for this budget yet.</p>
                    ) : (
                      expenses.slice(0, 6).map((expense: BudgetExpense) => (
                        <div key={expense.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#FAFBF9] px-3 py-2 dark:bg-[#111B16]">
                          <div className="min-w-0"><p className="truncate text-[11px] font-semibold text-[#1D2D24] dark:text-white">{expense.note}</p><p className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{expense.date}</p></div>
                          <span className="shrink-0 text-[11px] font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{money(expense.amount)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {dialog && (
        <Modal
          title={dialog.mode === 'edit' ? 'Edit budget line' : 'Add budget line'}
          description="Set the department, owner, quarter, and total allocation."
          icon={Wallet}
          saveLabel={dialog.mode === 'edit' ? 'Save changes' : 'Add budget'}
          onClose={closeAll}
          onSubmit={handleBudgetSubmit}
        >
          <SectionTitle>Budget details</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Department / budget name" htmlFor="budget-department" required error={budgetErrors.department}>
                <input id="budget-department" autoFocus value={budgetForm.department} onChange={(e) => patchBudgetForm({ department: e.target.value })} placeholder="e.g. Placement Advisory" className={inputClass(Boolean(budgetErrors.department))} />
              </Field>
            </div>
            <Field label="Owner" htmlFor="budget-owner">
              <input id="budget-owner" value={budgetForm.owner} onChange={(e) => patchBudgetForm({ owner: e.target.value })} placeholder="e.g. Maya Lin" className={inputClass()} />
            </Field>
            <Field label="Quarter" htmlFor="budget-quarter" required error={budgetErrors.quarter}>
              <div className="relative">
                <select id="budget-quarter" value={budgetForm.quarter} onChange={(e) => patchBudgetForm({ quarter: e.target.value })} className={`${inputClass()} appearance-none`}>
                  {quarterOptions(quarters).map((option) => <option key={option}>{option}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
              </div>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Total allocation" htmlFor="budget-allocated" required error={budgetErrors.allocated}>
                <input id="budget-allocated" type="number" min="0" value={budgetForm.allocated} onChange={(e) => patchBudgetForm({ allocated: e.target.value })} className={inputClass(Boolean(budgetErrors.allocated))} />
              </Field>
            </div>
          </div>
        </Modal>
      )}

      {expenseBudget && (
        <Modal
          title="Log an expense"
          description={`Record spend against ${expenseBudget.department}.`}
          icon={ReceiptText}
          saveLabel="Log expense"
          onClose={closeAll}
          onSubmit={handleExpenseSubmit}
        >
          <SectionTitle>Expense details</SectionTitle>
          <Field label="Amount" htmlFor="expense-amount" required error={expenseErrors.amount}>
            <input id="expense-amount" type="number" min="0" autoFocus value={expenseForm.amount} onChange={(e) => patchExpenseForm({ amount: e.target.value })} className={inputClass(Boolean(expenseErrors.amount))} />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {[250, 500, 1000, 2500].map((amount) => (
              <button key={amount} type="button" onClick={() => patchExpenseForm({ amount: String(amount) })} className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${Number(expenseForm.amount) === amount ? 'border-[#2F4F3E] bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]' : 'border-[#DCE3DC] text-[#5E7366] hover:bg-[#F4F6F4] dark:border-[#283D32] dark:text-[#9BB7A6]'}`}>{money(amount)}</button>
            ))}
          </div>
          <Field label="Note" htmlFor="expense-note" hint="Optional — what was this spend for?">
            <input id="expense-note" value={expenseForm.note} onChange={(e) => patchExpenseForm({ note: e.target.value })} placeholder="e.g. Tour travel expenses" className={inputClass()} />
          </Field>
          <p className="rounded-xl bg-[#FAFBF9] px-3 py-2.5 text-[11px] text-[#5E7366] dark:bg-[#111B16] dark:text-[#9BB7A6]">Remaining after this expense: <strong className="text-[#1D2D24] dark:text-white">{money(expenseBudget.allocated - expenseBudget.spent - (Number(expenseForm.amount) || 0))}</strong></p>
        </Modal>
      )}
    </div>
  );
};
