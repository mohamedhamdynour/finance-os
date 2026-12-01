import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { money, percent, assetValue, sectorWeights } from '../lib/finance/logic'
import { computeAlerts, type Snapshot, type Alert } from '../lib/finance/alerts'
import { computeRiskMetrics, riskLevel, riskScore } from '../lib/finance/risk'
import { DEFAULT_SETTINGS, type Asset, type Account, type Transaction, type Debt, type Settings } from '../lib/finance/types'
import { AssetDonut } from '../components/charts/AssetDonut'
import { NetWorthChart } from '../components/charts/NetWorthChart'
import { PnlBarChart } from '../components/charts/PnlBarChart'
import { AlertCard } from '../components/AlertCard'
import { Camera, TrendingDown, Activity, AlertTriangle, Target, Gauge, Loader2, ChevronDown, ChevronUp } from 'lucide-react'

export default function Analysis() {
  const [loading, setLoading] = useState(true)
  const [snapshotting, setSnapshotting] = useState(false)
  const [assets, setAssets] = useState<Asset[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [debts, setDebts] = useState<Debt[]>([])
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [showAllAlerts, setShowAllAlerts] = useState(false)

  const load = async () => {
    setLoading(true)
    const [a, ac, t, d, s, p] = await Promise.all([
      supabase.from('assets').select('*'),
      supabase.from('accounts').select('*'),
      supabase.from('transactions').select('*'),
      supabase.from('debts').select('*'),
      supabase.from('snapshots').select('*').order('date', { ascending: true }).limit(365),
      supabase.from('profiles').select('settings').single(),
    ])
    setAssets((a.data as Asset[]) || [])
    setAccounts((ac.data as Account[]) || [])
    setTransactions((t.data as Transaction[]) || [])
    setDebts((d.data as Debt[]) || [])
    setSnapshots((s.data as Snapshot[]) || [])
    setSettings({ ...DEFAULT_SETTINGS, ...((p.data?.settings as Partial<Settings>) || {}) })
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const takeSnapshot = async () => {
    setSnapshotting(true)
    try {
      const { error } = await supabase.rpc('record_snapshot')
      if (error) throw error
      await load()
    } catch (e: any) {
      alert(e.message || 'فشل تسجيل اللقطة')
    } finally {
      setSnapshotting(false)
    }
  }

  if (loading) {
    return <div className="text-center py-20 text-slate-400">جاري التحميل...</div>
  }

  const alerts = computeAlerts(assets, accounts, transactions, debts, snapshots, settings)
  const risk = computeRiskMetrics(snapshots)
  const score = riskScore(risk)
  const level = riskLevel(score)
  const sectors = sectorWeights(assets)
  const criticalCount = alerts.filter(a => a.level === 'critical').length
  const warningCount = alerts.filter(a => a.level === 'warning').length
  const visibleAlerts = showAllAlerts ? alerts : alerts.slice(0, 6)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">التحليل والمخاطر</h1>
          <p className="text-slate-500 text-sm mt-1">
            تحليل آلي مبني على بياناتك — ليس توصية استثمارية
          </p>
        </div>
        <button onClick={takeSnapshot} disabled={snapshotting}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium disabled:opacity-50">
          {snapshotting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
          تسجيل لقطة اليوم
        </button>
      </div>

      {/* مؤشر المخاطر المركب */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <Gauge className="w-4 h-4 text-slate-400" />
            <p className="text-xs font-bold text-slate-500">المخاطر العامة</p>
          </div>
          <p className={`text-3xl font-black ${
            level.color === 'emerald' ? 'text-emerald-600' :
            level.color === 'amber' ? 'text-amber-600' : 'text-red-600'
          }`}>{score}<span className="text-base text-slate-400">/100</span></p>
          <p className={`text-sm font-bold mt-1 ${
            level.color === 'emerald' ? 'text-emerald-600' :
            level.color === 'amber' ? 'text-amber-600' : 'text-red-600'
          }`}>{level.label}</p>
          <div className="h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className={`h-full rounded-full transition-all ${
              level.color === 'emerald' ? 'bg-emerald-500' :
              level.color === 'amber' ? 'bg-amber-500' : 'bg-red-500'
            }`} style={{ width: `${score}%` }} />
          </div>
        </div>

        <RiskCard
          icon={TrendingDown}
          label="أقصى تراجع"
          value={`${risk.maxDrawdown.toFixed(1)}%`}
          sub={`الحالي: ${risk.currentDrawdown.toFixed(1)}%`}
          color={risk.maxDrawdown < -20 ? 'red' : risk.maxDrawdown < -10 ? 'amber' : 'emerald'}
        />
        <RiskCard
          icon={Activity}
          label="التقلب السنوي"
          value={`${risk.volatility.toFixed(1)}%`}
          sub={`Sharpe: ${risk.sharpeRatio.toFixed(2)}`}
          color={risk.volatility > 30 ? 'red' : risk.volatility > 20 ? 'amber' : 'emerald'}
        />
        <RiskCard
          icon={AlertTriangle}
          label="VaR (95%)"
          value={`${risk.valueAtRisk95.toFixed(2)}%`}
          sub={`${risk.sampleSize} يوم بيانات`}
          color={risk.valueAtRisk95 > 4 ? 'red' : risk.valueAtRisk95 > 2 ? 'amber' : 'emerald'}
        />
      </div>

      {risk.insufficientData && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl p-4 text-sm">
          ℹ️ تحتاج إلى لقطات يومية أكثر ({risk.sampleSize}/10) لحساب مؤشرات المخاطر بدقة. سجّل لقطة يوميًا.
        </div>
      )}

      {/* التحذيرات */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold text-slate-900">التنبيهات النشطة</h3>
            <div className="flex gap-1">
              {criticalCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                  {criticalCount} حرج
                </span>
              )}
              {warningCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                  {warningCount} تحذير
                </span>
              )}
              {criticalCount === 0 && warningCount === 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                  سليم ✓
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="p-5 space-y-2">
          {visibleAlerts.map(a => <AlertCard key={a.id} alert={a} />)}
          {alerts.length > 6 && (
            <button onClick={() => setShowAllAlerts(!showAllAlerts)}
              className="w-full py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg flex items-center justify-center gap-1">
              {showAllAlerts ? (
                <><ChevronUp className="w-3.5 h-3.5" /> عرض أقل</>
              ) : (
                <><ChevronDown className="w-3.5 h-3.5" /> عرض كل التنبيهات ({alerts.length})</>
              )}
            </button>
          )}
        </div>
      </div>

      {/* الرسوم */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="font-bold text-slate-900 mb-3 text-sm">توزيع الأصول</h3>
          <AssetDonut assets={assets} />
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="font-bold text-slate-900 mb-3 text-sm">أرباح / خسائر المراكز</h3>
          <PnlBarChart assets={assets} />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h3 className="font-bold text-slate-900 mb-3 text-sm">تطور صافي الثروة</h3>
        <NetWorthChart snapshots={snapshots} />
      </div>

      {/* توزيع القطاعات */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h3 className="font-bold text-slate-900 mb-4 text-sm">توزيع القطاعات</h3>
        {sectors.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد بيانات</p>
        ) : (
          <div className="space-y-3">
            {sectors.map((s, i) => (
              <div key={s.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{s.name}</span>
                  <span className="text-slate-500">{percent(s.pct)} · {money(s.value)}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${Math.min(s.pct, 100)}%`, background: ['#3b82f6','#10b981','#f59e0b','#8b5cf6','#06b6d4','#ec4899','#64748b'][i % 7] }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ملخص مؤشرات تفصيلي */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h3 className="font-bold text-slate-900 mb-4 text-sm">مؤشرات تفصيلية</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <Metric label="Sharpe" value={risk.sharpeRatio.toFixed(2)} />
          <Metric label="Sortino" value={risk.sortinoRatio.toFixed(2)} />
          <Metric label="أيام إيجابية" value={String(risk.positiveDays)} />
          <Metric label="أيام سلبية" value={String(risk.negativeDays)} />
          <Metric label="أفضل يوم" value={`${risk.bestDay.toFixed(2)}%`} positive />
          <Metric label="أسوأ يوم" value={`${risk.worstDay.toFixed(2)}%`} negative />
          <Metric label="عدد اللقطات" value={String(snapshots.length)} />
          <Metric label="عينة التحليل" value={`${risk.sampleSize} يوم`} />
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 leading-relaxed">
        ⚠️ <strong>تنبيه:</strong> مؤشرات المخاطر (Sharpe, Sortino, VaR, Max Drawdown) محسوبة من لقطات صافي الثروة اليومية.
        إذا كنت تُضيف أو تسحب أموالاً بشكل متكرر، فإن هذه المقاييس ستكون مضللة لأنها لا تفرق بين العائد الحقيقي والتدفق النقدي.
        للحصول على مقاييس دقيقة، استخدم Time-Weighted Returns (TWR) — وهي ميزة مخطط لها لاحقًا.
      </div>
    </div>
  )
}

function RiskCard({ icon: Icon, label, value, sub, color }: {
  icon: any; label: string; value: string; sub: string
  color: 'emerald' | 'amber' | 'red'
}) {
  const map = {
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  }
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${map[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
        <p className="text-xs font-bold text-slate-500">{label}</p>
      </div>
      <p className="text-2xl font-black text-slate-900">{value}</p>
      <p className="text-xs text-slate-400 mt-1">{sub}</p>
    </div>
  )
}

function Metric({ label, value, positive, negative }: {
  label: string; value: string; positive?: boolean; negative?: boolean
}) {
  return (
    <div className="bg-slate-50 rounded-xl p-3">
      <p className="text-[10px] text-slate-500 mb-0.5">{label}</p>
      <p className={`font-bold text-sm ${
        positive ? 'text-emerald-600' : negative ? 'text-red-600' : 'text-slate-900'
      }`}>{value}</p>
    </div>
  )
}
