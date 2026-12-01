import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  computeTotals, money, percent, weightOf, assetTypeLabel, assetValue
} from '../lib/finance/logic'
import { computeAlerts, type Snapshot } from '../lib/finance/alerts'
import { DEFAULT_SETTINGS, type Asset, type Account, type Transaction, type Debt, type Settings } from '../lib/finance/types'
import { AlertCard } from '../components/AlertCard'
import { Wallet, TrendingUp, TrendingDown, Coins, AlertTriangle, ChevronLeft } from 'lucide-react'

export default function Dashboard() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [debts, setDebts] = useState<Debt[]>([])
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const [a, ac, t, d, s, p] = await Promise.all([
        supabase.from('assets').select('*'),
        supabase.from('accounts').select('*'),
        supabase.from('transactions').select('*').order('date', { ascending: false }).limit(50),
        supabase.from('debts').select('*'),
        supabase.from('snapshots').select('*').order('date', { ascending: true }).limit(365),
        supabase.from('profiles').select('settings').single(),
      ])
      setAssets((a.data as Asset[]) || [])
      setAccounts((ac.data as Account[]) || [])
      setTransactions((t.data as Transaction[]) || [])
      setDebts((d.data as Debt[]) || [])
      setSnapshots((s.data as Snapshot[]) || [])
      if (p.data?.settings) {
        setSettings({ ...DEFAULT_SETTINGS, ...(p.data.settings as Partial<Settings>) })
      }
      setLoading(false)
    })()
  }, [])

  if (loading) {
    return <div className="text-center py-20 text-slate-400">جاري التحميل...</div>
  }

  const totals = computeTotals(assets, accounts, transactions, debts)
  const topAssets = [...assets]
    .filter(a => a.quantity > 0)
    .sort((x, y) => assetValue(y) - assetValue(x))
    .slice(0, 5)

  const alerts = computeAlerts(assets, accounts, transactions, debts, snapshots, settings)
  const topAlerts = alerts.slice(0, 3)
  const activeCount = alerts.filter(a => a.level === 'critical' || a.level === 'warning').length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">لوحة التحكم</h1>
        <p className="text-slate-500 text-sm mt-1">صورة شاملة لصافي ثروتك واستثماراتك.</p>
      </div>

      {/* صافي الثروة */}
      <div className="bg-gradient-to-l from-slate-900 via-blue-900 to-blue-700 rounded-2xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-72 h-72 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-10">
          <p className="text-blue-200 text-sm font-medium mb-2">صافي الثروة</p>
          <h2 className="text-3xl md:text-4xl font-black">{money(totals.netWorth)}</h2>
          <p className="text-blue-200 text-xs mt-2">الأصول + السيولة + المستحقات − الالتزامات</p>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={Wallet} label="السيولة المتاحة" value={money(totals.cash)} color="blue" />
        <StatCard icon={Coins} label="قيمة الاستثمارات" value={money(totals.investments)} color="violet" />
        <StatCard
          icon={totals.pnl >= 0 ? TrendingUp : TrendingDown}
          label="ربح / خسارة غير محققة"
          value={`${totals.pnl >= 0 ? '+' : ''}${money(totals.pnl)}`}
          sub={percent(totals.unrealizedPct)}
          color={totals.pnl >= 0 ? 'emerald' : 'red'}
        />
      </div>

      {/* تنبيهات سريعة */}
      {topAlerts.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-slate-900 text-sm">تنبيهات سريعة</h3>
              {activeCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                  {activeCount}
                </span>
              )}
            </div>
            <a href="#/analysis" className="text-xs text-blue-600 font-medium flex items-center gap-1 hover:text-blue-700">
              عرض الكل <ChevronLeft className="w-3 h-3" />
            </a>
          </div>
          <div className="p-4 space-y-2">
            {topAlerts.map(a => <AlertCard key={a.id} alert={a} />)}
          </div>
        </div>
      )}

      {/* أكبر المراكز */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">أكبر المراكز</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="p-4 font-medium">الأصل</th>
                <th className="p-4 font-medium">النوع</th>
                <th className="p-4 font-medium">القيمة السوقية</th>
                <th className="p-4 font-medium">الوزن</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {topAssets.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-400 text-sm">
                    لا توجد أصول مسجلة. ابدأ بإضافة أصل من صفحة المحفظة.
                  </td>
                </tr>
              )}
              {topAssets.map(a => (
                <tr key={a.id} className="hover:bg-slate-50/50">
                  <td className="p-4 font-medium text-slate-900">{a.name}</td>
                  <td className="p-4 text-slate-600">{assetTypeLabel(a.type)}</td>
                  <td className="p-4 font-medium">{money(assetValue(a))}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded-full text-xs bg-slate-100 text-slate-700">
                      {percent(weightOf(a, assets))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: any; label: string; value: string; sub?: string
  color: 'blue' | 'violet' | 'emerald' | 'red'
}) {
  const styles = {
    blue: 'bg-blue-50 text-blue-600',
    violet: 'bg-violet-50 text-violet-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
  }[color]
  const textColor = {
    blue: 'text-slate-900', violet: 'text-slate-900',
    emerald: 'text-emerald-600', red: 'text-red-600'
  }[color]
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${styles}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-slate-500 text-xs">{label}</p>
        <p className={`text-lg font-bold truncate ${textColor}`}>{value}</p>
        {sub && <p className="text-xs text-slate-400">{sub}</p>}
      </div>
    </div>
  )
}
