import type { Asset, Account, Transaction, Debt, Settings } from './types'
import { assetValue, assetPnlPct, weightOf, sectorWeights, computeTotals, money, percent } from './logic'

export interface Alert {
  id: string
  level: 'critical' | 'warning' | 'info' | 'ok'
  title: string
  detail: string
  source: string
}

const daysBetween = (a: string, b: string) =>
  Math.floor((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000)

export const today = () => new Date().toISOString().slice(0, 10)

export interface Snapshot {
  date: string
  net_worth: number
  investments: number
  cash: number
}

export function computeAlerts(
  assets: Asset[],
  accounts: Account[],
  transactions: Transaction[],
  debts: Debt[],
  snapshots: Snapshot[],
  settings: Settings
): Alert[] {
  const out: Alert[] = []
  const t = computeTotals(assets, accounts, transactions, debts)
  const active = assets.filter(a => a.quantity > 0)
  const add = (level: Alert['level'], title: string, detail: string, source = 'قاعدة ثابتة') =>
    out.push({ id: `${level}-${title}-${out.length}`, level, title, detail, source })

  // 1) أرصدة سالبة
  if (t.cash < 0) add('critical', 'رصيد نقدي سالب', 'إجمالي أرصدة الحسابات أصبح أقل من صفر. راجع العمليات المسجلة.')
  accounts.forEach(a => {
    if (Number(a.balance) < 0) add('critical', `رصيد سالب: ${a.name}`, `الرصيد الحالي ${money(a.balance)}.`)
    if (Number(a.min_balance) > 0 && Number(a.balance) < Number(a.min_balance))
      add('warning', `رصيد أقل من الحد: ${a.name}`, `الرصيد ${money(a.balance)} أقل من الحد ${money(a.min_balance)}.`)
  })

  // 2) السيولة
  const cashPct = t.cash + t.investments > 0 ? (t.cash / (t.cash + t.investments)) * 100 : 0
  if (t.investments > 0 && cashPct < settings.minCashPct)
    add('warning', 'السيولة أقل من الحد المستهدف',
      `السيولة تمثل ${percent(cashPct)} من (نقد + استثمارات)، مقابل حد ${percent(settings.minCashPct)}.`)
  if (t.cash < settings.minCashReserve)
    add('warning', 'السيولة أقل من احتياطيك المحدد',
      `السيولة ${money(t.cash)}، والحد الأدنى ${money(settings.minCashReserve)}.`)

  // 3) تركيز الأصول + خسائر + أسعار قديمة
  active.forEach(a => {
    const w = weightOf(a, assets)
    if (w > settings.maxAssetPct)
      add('warning', `تركيز مرتفع في ${a.symbol || a.name}`,
        `وزن المركز ${percent(w)} مقابل حد ${percent(settings.maxAssetPct)}.`)

    const pnlPct = assetPnlPct(a)
    if (pnlPct <= -settings.lossWarnPct)
      add('warning', `خسارة غير محققة في ${a.symbol || a.name}`,
        `الخسارة ${percent(pnlPct)} من متوسط التكلفة. راجع الأسباب ولا تبع آليًا.`)

    if (!Number(a.current_price))
      add('critical', `سعر غير مسجل: ${a.symbol || a.name}`, 'أدخل آخر سعر معروف وتاريخه.')

    if (a.price_date) {
      const age = daysBetween(a.price_date, today())
      if (age > settings.stalePriceDays)
        add('warning', `سعر قديم: ${a.symbol || a.name}`,
          `آخر تحديث ${a.price_date}؛ مرّ ${age} يومًا.`)
    } else {
      add('warning', `تاريخ سعر مفقود: ${a.symbol || a.name}`, 'سجّل تاريخ السعر لتقييم حداثته.')
    }
  })

  // 4) تركيز قطاعي
  sectorWeights(assets).forEach(s => {
    if (s.pct > settings.maxSectorPct)
      add('warning', `تركيز قطاعي مرتفع: ${s.name}`,
        `وزن القطاع ${percent(s.pct)} مقابل حد ${percent(settings.maxSectorPct)}.`)
  })

  // 5) وزن الذهب
  const goldValue = active.filter(a => a.type === 'gold').reduce((s, a) => s + assetValue(a), 0)
  const goldPct = t.investments > 0 ? (goldValue / t.investments) * 100 : 0
  if (goldPct > settings.maxGoldPct)
    add('warning', 'وزن الذهب أعلى من الحد',
      `الذهب يمثل ${percent(goldPct)} من الاستثمارات مقابل حد ${percent(settings.maxGoldPct)}.`)

  // 6) التراجع من القمة
  const peak = Math.max(0, ...snapshots.map(s => Number(s.net_worth)), t.netWorth)
  if (peak > 0 && snapshots.length > 1) {
    const dd = ((t.netWorth - peak) / peak) * 100
    if (dd <= -settings.drawdownCriticalPct)
      add('critical', 'هبوط كبير من أعلى قيمة مسجلة',
        `صافي الثروة أقل من أعلى قمة بنسبة ${percent(Math.abs(dd))} (حد حرج ${percent(settings.drawdownCriticalPct)}).`)
    else if (dd <= -settings.drawdownWarnPct)
      add('warning', 'تراجع من أعلى قيمة مسجلة',
        `صافي الثروة أقل من أعلى قمة بنسبة ${percent(Math.abs(dd))}.`)
  }

  // 7) الديون
  debts.forEach(d => {
    if (!Number(d.remaining) || Number(d.remaining) <= 0) return
    if (!d.due_date) {
      add('info', `دين بدون تاريخ استحقاق: ${d.name}`, 'حدد تاريخ الاستحقاق لتفعيل التنبيهات.')
      return
    }
    const days = daysBetween(today(), d.due_date)
    if (days < 0)
      add('critical', `التزام متأخر: ${d.name}`,
        `متأخر ${Math.abs(days)} يومًا، المتبقي ${money(d.remaining)}.`)
    else if (days <= 7)
      add('warning', `استحقاق قريب: ${d.name}`,
        `المتبقي ${money(d.remaining)} ويستحق خلال ${days} يوم.`)
  })

  // 8) أهداف متعثرة
  // (نتجاهلها هنا لأن صفحة الأهداف تتولاها)

  // 9) لا أصول
  if (active.length === 0)
    add('info', 'لا توجد أصول مسجلة', 'أضف أصولاً لتفعيل تحليل التوزيع والمخاطر.')

  // 10) لا مشاكل
  if (out.length === 0)
    add('ok', 'لا توجد تحذيرات نشطة', 'هذا لا يعني عدم وجود مخاطر — فقط لم تُتجاوز حدود القواعد الحالية.')

  const order = { critical: 0, warning: 1, info: 2, ok: 3 }
  return out.sort((a, b) => order[a.level] - order[b.level])
}

export const alertStyle: Record<Alert['level'], { bg: string; border: string; text: string; icon: string }> = {
  critical: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', icon: 'bg-red-100 text-red-600' },
  warning: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', icon: 'bg-amber-100 text-amber-600' },
  info: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'bg-blue-100 text-blue-600' },
  ok: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', icon: 'bg-emerald-100 text-emerald-600' },
}
