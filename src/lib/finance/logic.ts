import type { Asset, Account, Transaction, Debt } from './types'

export const assetValue = (a: Asset) => Math.max(0, a.quantity) * Math.max(0, a.current_price)
export const assetCost = (a: Asset) => Math.max(0, a.quantity) * Math.max(0, a.avg_cost)
export const assetPnl = (a: Asset) => assetValue(a) - assetCost(a)
export const assetPnlPct = (a: Asset) => {
  const c = assetCost(a)
  return c > 0 ? (assetPnl(a) / c) * 100 : 0
}

export interface Totals {
  investments: number
  cost: number
  cash: number
  liabilities: number
  receivables: number
  netWorth: number
  pnl: number
  unrealizedPct: number
  realized: number
  dividends: number
}

export function computeTotals(
  assets: Asset[],
  accounts: Account[],
  transactions: Transaction[],
  debts: Debt[]
): Totals {
  const active = assets.filter(a => a.quantity > 0)
  const investments = active.reduce((s, a) => s + assetValue(a), 0)
  const cost = active.reduce((s, a) => s + assetCost(a), 0)
  const cash = accounts.reduce((s, a) => s + Number(a.balance), 0)
  const liabilities = debts.filter(d => d.kind === 'owed').reduce((s, d) => s + Number(d.remaining), 0)
  const receivables = debts.filter(d => d.kind === 'receivable').reduce((s, d) => s + Number(d.remaining), 0)
  const pnl = active.reduce((s, a) => s + assetPnl(a), 0)
  const netWorth = cash + investments + receivables - liabilities
  const realized = transactions.reduce((s, t) => s + Number(t.realized_pnl || 0), 0)
  const dividends = transactions.filter(t => t.type === 'dividend').reduce((s, t) => s + Number(t.amount), 0)
  const unrealizedPct = cost > 0 ? (pnl / cost) * 100 : 0
  return { investments, cost, cash, liabilities, receivables, netWorth, pnl, unrealizedPct, realized, dividends }
}

export function weightOf(asset: Asset, assets: Asset[]): number {
  const total = assets.filter(a => a.quantity > 0).reduce((s, a) => s + assetValue(a), 0)
  return total > 0 ? (assetValue(asset) / total) * 100 : 0
}

export function sectorWeights(assets: Asset[]) {
  const map: Record<string, number> = {}
  assets.filter(a => a.quantity > 0).forEach(a => {
    const k = a.sector || a.type
    map[k] = (map[k] || 0) + assetValue(a)
  })
  const total = Object.values(map).reduce((s, v) => s + v, 0) || 1
  return Object.entries(map)
    .map(([name, value]) => ({ name, value, pct: (value / total) * 100 }))
    .sort((a, b) => b.value - a.value)
}

const fmt = new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 })
const num = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 3 })
export const money = (v: number) => fmt.format(Number(v) || 0)
export const number = (v: number) => num.format(Number(v) || 0)
export const percent = (v: number) => `${(Number(v) || 0).toFixed(1)}%`
export const dateFmt = (d?: string) =>
  d ? new Date(d + 'T12:00:00').toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'

export const assetTypeLabel = (t: string) =>
  ({ stock: 'سهم', fund: 'صندوق', gold: 'ذهب', certificate: 'شهادة', other: 'أصل آخر' } as Record<string, string>)[t] || t

export const txLabel = (t: string) =>
  ({
    buy: 'شراء', sell: 'بيع', dividend: 'توزيعات', deposit: 'إيداع', withdrawal: 'سحب',
    income: 'دخل', expense: 'مصروف', interest: 'عائد', fee: 'رسوم',
    transfer: 'تحويل', debt_payment: 'سداد دين', debt_collection: 'تحصيل', opening: 'رصيد افتتاحي',
  } as Record<string, string>)[t] || t

export const findAccountName = (accounts: { id: string; name: string }[], id?: string) =>
  accounts.find(a => a.id === id)?.name || ''
