import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { computeTotals, money, percent, weightOf, assetTypeLabel, assetValue, dateFmt, txLabel, findAccountName } from '../lib/finance/logic'
import { computeAlerts, type Snapshot } from '../lib/finance/alerts'
import { DEFAULT_SETTINGS, type Asset, type Account, type Transaction, type Debt, type Settings } from '../lib/finance/types'
import { AlertCard } from '../components/AlertCard'

const COLORS = ['#3769e8', '#16866a', '#d59a25', '#7758d8', '#087f8c', '#d65a79', '#7a879a']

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
      if (p.data?.settings) setSettings({ ...DEFAULT_SETTINGS, ...(p.data.settings as Partial<Settings>) })
      setLoading(false)
    })()
  }, [])

  if (loading) return <div className="empty">جاري التحميل...</div>

  const t = computeTotals(assets, accounts, transactions, debts)
  const alerts = computeAlerts(assets, accounts, transactions, debts, snapshots, settings)
  const crit = alerts.filter(a => a.level === 'critical').length
  const warn = alerts.filter(a => a.level === 'warning').length
  const topAssets = assets.filter(a => a.quantity > 0).sort((x, y) => assetValue(y) - assetValue(x)).slice(0, 5)
  const lastTx = transactions.slice().sort((x, y) => (y.date || '').localeCompare(x.date || '')).slice(0, 6)

  return (
    <>
      <header className="topbar">
        <div className="heading">
          <h2>لوحة التحكم</h2>
          <p>صورة شاملة لصافي ثروتك، استثماراتك، والسيولة والمخاطر.</p>
        </div>
        <div className="top-actions">
          <a className="btn btn-primary" href="#/transactions">＋ عملية جديدة</a>
        </div>
      </header>

      <div className="content">
        {/* HERO */}
        <section className="card hero">
          <div className="hero-inner">
            <div>
              <div className="hero-eyebrow"><span className="dot"></span> صافي الثروة المسجل</div>
              <div className="hero-total">{money(t.netWorth)}</div>
              <div className="hero-caption">الأصول + السيولة + المستحقات لك − الالتزامات</div>
            </div>
            <div className="hero-metrics">
              <div className="hero-metric"><span>قيمة الاستثمارات</span><strong>{money(t.investments)}</strong></div>
              <div className="hero-metric"><span>السيولة المتاحة</span><strong>{money(t.cash)}</strong></div>
              <div className="hero-metric"><span>ربح / خسارة</span><strong className={t.pnl < 0 ? 'negative' : ''}>{t.pnl >= 0 ? '+' : ''}{money(t.pnl)}</strong></div>
            </div>
          </div>
        </section>

        {/* KPI */}
        <section className="grid kpis">
          <Kpi label="تكلفة الأصول" value={money(t.cost)} foot="على أساس متوسط التكلفة" icon="▤" accent="blue" />
          <Kpi label="العائد غير المحقق" value={`${t.pnl >= 0 ? '+' : ''}${money(t.pnl)}`} foot={percent(t.unrealizedPct) + ' من التكلفة'} icon="↗" accent={t.pnl >= 0 ? 'green' : 'red'} valueClass={t.pnl >= 0 ? 'positive' : 'negative'} />
          <Kpi label="التوزيعات المسجلة" value={money(t.dividends)} foot="إجمالي ما سجلته في الدفتر" icon="◉" accent="violet" />
          <Kpi label="الديون الصافية" value={money(t.liabilities - t.receivables)} foot="الالتزامات − المستحقات لك" icon="⇅" accent={(t.liabilities - t.receivables) > 0 ? 'amber' : 'green'} />
        </section>

        {/* DONUT + ALERTS */}
        <section className="grid two-col">
          <article className="card">
            <div className="card-head">
              <div>
                <h3 className="card-title">توزيع الاستثمارات</h3>
                <div className="card-sub">حسب نوع الأصل، بالقيمة السوقية</div>
              </div>
              <a className="btn btn-sm" href="#/analysis">تحليل مفصل ↗</a>
            </div>
            <div className="card-body">{dashboardDonut(assets)}</div>
          </article>

          <article className="card">
            <div className="card-head">
              <div>
                <h3 className="card-title">مركز التنبيهات</h3>
                <div className="card-sub">قواعد ثابتة — بدون AI</div>
              </div>
              <span className={`pill ${crit ? 'pill-red' : warn ? 'pill-amber' : 'pill-green'}`}>
                {crit} حرج · {warn} تنبيه
              </span>
            </div>
            <div className="card-body">
              <div className="alerts">
                {alerts.slice(0, 4).map(a => <AlertCard key={a.id} alert={a} />)}
              </div>
            </div>
          </article>
        </section>

        {/* TOP ASSETS */}
        <section className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">أكبر المراكز الحالية</h3>
              <div className="card-sub">القيمة والربح مبنيان على آخر سعر أدخلته</div>
            </div>
            <a className="btn btn-sm" href="#/portfolio">كل الأصول ↗</a>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الأصل</th><th>النوع</th><th>الكمية</th><th>متوسط التكلفة</th>
                  <th>آخر سعر</th><th>القيمة السوقية</th><th>ربح/خسارة</th><th>الوزن</th>
                </tr>
              </thead>
              <tbody>
                {topAssets.length === 0 ? (
                  <tr><td colSpan={8} className="empty">لا توجد أصول مسجلة.</td></tr>
                ) : topAssets.map(a => {
                  const pnl = assetValue(a) - (a.quantity * a.avg_cost)
                  const pnlPct = a.avg_cost > 0 ? (pnl / (a.quantity * a.avg_cost)) * 100 : 0
                  return (
                    <tr key={a.id}>
                      <td>
                        <div className="asset-cell">
                          <div className="asset-avatar">{(a.symbol || a.name).slice(0, 4)}</div>
                          <div>
                            <strong>{a.name}</strong>
                            <small>{a.symbol || assetTypeLabel(a.type)}</small>
                          </div>
                        </div>
                      </td>
                      <td>{assetTypeLabel(a.type)}</td>
                      <td className="num">{a.quantity} {a.unit}</td>
                      <td className="num">{money(a.avg_cost)}</td>
                      <td className="num">{money(a.current_price)}</td>
                      <td className="num">{money(assetValue(a))}</td>
                      <td className={`num ${pnl >= 0 ? 'positive' : 'negative'}`}>
                        {pnl >= 0 ? '+' : ''}{money(pnl)} <small>({percent(pnlPct)})</small>
                      </td>
                      <td><span className="pill pill-gray">{percent(weightOf(a, assets))}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* LAST TX */}
        <section className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">آخر العمليات</h3>
              <div className="card-sub">آخر الحركات المسجلة في الدفتر</div>
            </div>
            <a className="btn btn-sm" href="#/transactions">السجل الكامل ↗</a>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>التاريخ</th><th>العملية</th><th>الأصل / الحساب</th><th>القيمة</th></tr>
              </thead>
              <tbody>
                {lastTx.length === 0 ? (
                  <tr><td colSpan={4} className="empty">لا توجد عمليات مسجلة بعد.</td></tr>
                ) : lastTx.map(x => (
                  <tr key={x.id}>
                    <td>{dateFmt(x.date)}</td>
                    <td>
                      <span className={`pill ${
                        ['sell', 'dividend', 'deposit', 'income', 'interest', 'debt_collection'].includes(x.type) ? 'pill-green'
                        : ['withdrawal', 'expense', 'buy', 'fee', 'debt_payment'].includes(x.type) ? 'pill-amber'
                        : 'pill-gray'
                      }`}>{txLabel(x.type)}</span>
                    </td>
                    <td>{x.asset_id || findAccountName(accounts, x.account_id) || '—'}</td>
                    <td className="num">{money(x.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="footer-note">
          مهم: النظام لا يجلب أسعار السوق تلقائيًا ولا يقدم توصيات شراء أو بيع. حداثة البيانات مسؤوليتك.
        </div>
      </div>
    </>
  )
}

function Kpi({ label, value, foot, icon, accent, valueClass }: {
  label: string; value: string; foot?: string; icon: string; accent: string; valueClass?: string
}) {
  const map: Record<string, [string, string]> = {
    blue: ['var(--blue2)', 'var(--blue)'],
    green: ['var(--green2)', 'var(--green)'],
    red: ['var(--red2)', 'var(--red)'],
    amber: ['var(--amber2)', 'var(--amber)'],
    violet: ['var(--violet2)', 'var(--violet)'],
  }
  const [bg, fg] = map[accent] || map.blue
  return (
    <article className="card kpi" style={{ ['--accent-bg' as any]: bg, ['--accent' as any]: fg }}>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-icon">{icon}</span>
      </div>
      <div className={`kpi-value ${valueClass || ''}`}>{value}</div>
      <div className="kpi-foot">{foot}</div>
    </article>
  )
}

function dashboardDonut(assets: Asset[]) {
  const active = assets.filter(a => a.quantity > 0)
  const groups = [
    { name: 'أسهم وصناديق', value: active.filter(a => ['stock', 'fund'].includes(a.type)).reduce((s, a) => s + assetValue(a), 0) },
    { name: 'ذهب', value: active.filter(a => a.type === 'gold').reduce((s, a) => s + assetValue(a), 0) },
    { name: 'شهادات', value: active.filter(a => a.type === 'certificate').reduce((s, a) => s + assetValue(a), 0) },
    { name: 'أخرى', value: active.filter(a => !['stock', 'fund', 'gold', 'certificate'].includes(a.type)).reduce((s, a) => s + assetValue(a), 0) },
  ].filter(g => g.value > 0)
  const total = groups.reduce((s, g) => s + g.value, 0)
  if (total === 0) return <div className="empty">لا توجد استثمارات مسجلة</div>

  let cur = 0
  const stops = groups.map((g, i) => {
    const start = cur
    cur += (g.value / total) * 100
    return `${COLORS[i % COLORS.length]} ${start}% ${cur}%`
  }).join(',')

  return (
    <div className="split">
      <div className="donut" style={{ background: `conic-gradient(${stops})` }}>
        <div className="donut-center">
          <strong>{money(total)}</strong>
          <span>إجمالي الاستثمارات</span>
        </div>
      </div>
      <div className="legend">
        {groups.map((g, i) => (
          <div key={g.name} className="legend-row">
            <div className="legend-name">
              <span className="legend-dot" style={{ background: COLORS[i % COLORS.length] }}></span>
              <span>{g.name}</span>
            </div>
            <strong>{percent((g.value / total) * 100)}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}
