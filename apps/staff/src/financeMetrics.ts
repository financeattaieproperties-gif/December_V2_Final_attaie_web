import type { FinanceDeposit, HrContract } from '../../../packages/staff-contracts/types';

type Currency = HrContract['currency'];
const kabulMonth = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit',
});
const cents = (value: number) => Number.isFinite(Number(value)) ? Math.round(Math.max(0, Number(value)) * 100) : 0;

function recordMonth(value?: string | null): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value.slice(0, 7) : null;
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return null;
  const parts = kabulMonth.formatToParts(parsed);
  return `${parts.find((part) => part.type === 'year')!.value}-${parts.find((part) => part.type === 'month')!.value}`;
}

/** Read-only summary: never combine currencies or infer historical outstanding balances. */
export function buildFinanceMetrics(
  contracts: HrContract[], deposits: FinanceDeposit[], currency: Currency, now = new Date(),
) {
  const currencyContracts = contracts.filter((contract) => contract.currency === currency);
  const issuedContracts = currencyContracts.filter((contract) => contract.status === 'issued' || contract.status === 'amended');
  const postedDeposits = deposits.filter((deposit) => deposit.currency === currency && deposit.status === 'posted');
  const pendingDeposits = deposits.filter((deposit) => deposit.currency === currency && deposit.status === 'draft');
  const overdueInstallments = issuedContracts.flatMap((contract) => contract.installments).filter((installment) => installment.status === 'overdue');
  const total = (records: FinanceDeposit[]) => records.reduce((sum, record) => sum + cents(record.amount), 0) / 100;
  const currentMonth = recordMonth(now.toISOString())!;
  const [year, month] = currentMonth.split('-').map(Number);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 6 + index, 1));
    return { key: date.toISOString().slice(0, 7), scheduled: 0, collected: 0 };
  });
  const byMonth = new Map(months.map((month) => [month.key, month]));
  for (const contract of issuedContracts) {
    for (const installment of contract.installments) {
      const key = recordMonth(installment.dueDate);
      const bucket = key ? byMonth.get(key) : undefined;
      if (bucket) bucket.scheduled += cents(installment.scheduledAmount);
    }
  }
  for (const deposit of postedDeposits) {
    const key = recordMonth(deposit.paymentDate || deposit.postedAt || deposit.createdAt);
    const bucket = key ? byMonth.get(key) : undefined;
    if (bucket) bucket.collected += cents(deposit.amount);
  }
  return {
    currencyContracts, issuedContracts, postedDeposits, pendingDeposits, overdueInstallments,
    collectedTotal: total(postedDeposits), pendingTotal: total(pendingDeposits),
    overdueTotal: overdueInstallments.reduce((sum, installment) => sum + Math.max(0, cents(installment.scheduledAmount) - cents(installment.paidAmount)), 0) / 100,
    monthlyCashflow: months.map((month) => ({ ...month, scheduled: month.scheduled / 100, collected: month.collected / 100 })),
  };
}

export function formatFinanceAmount(amount: number, currency: Currency, language = 'en'): string {
  return new Intl.NumberFormat(language === 'fa' ? 'fa-AF-u-nu-latn' : 'en-US', {
    style: 'currency', currency, currencyDisplay: 'code', maximumFractionDigits: 2,
  }).format(amount);
}
