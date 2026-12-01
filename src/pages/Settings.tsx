import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { DEFAULT_SETTINGS, type Settings as SettingsType } from '../lib/finance/types'
import { money } from '../lib/finance/logic'
import {
  Save, Loader2, Download, Upload, Trash2, Shield, Settings as SI,
  FileJson, FileSpreadsheet, LogOut, AlertTriangle, User, Pencil, X,
} from 'lucide-react'

const RULE_FIELDS: {
  key: keyof SettingsType; label: string; desc: string;
  unit: '%' | 'يوم' | 'EGP'; min: number; max?: number; step?: number
}[] = [
  { key: 'maxAssetPct', label: 'أقصى وزن لمركز واحد', desc: 'تنبيه عند تجاوز وزن أي سهم/صندوق هذا الحد من الاستثمارات', unit: '%', min: 1, max: 100 },
  { key: 'maxSectorPct', label: 'أقصى وزن لقطاع', desc: 'تنبيه عند تركز الاستثمارات في قطاع واحد', unit: '%', min: 1, max: 100 },
  { key: 'maxGoldPct', label: 'أقصى وزن للذهب', desc: 'تنبيه إذا زاد وزن الذهب عن هذا الحد', unit: '%', min: 1, max: 100 },
  { key: 'minCashPct', label: 'أقل نسبة سيولة', desc: 'الحد الأدنى للسيولة كنسبة من (نقد + استثمارات)', unit: '%', min: 0, max: 100 },
  { key: 'lossWarnPct', label: 'حد تحذير الخسارة', desc: 'تنبيه عند تجاوز خسارة المركز هذه النسبة من متوسط التكلفة', unit: '%', min: 1, max: 100 },
  { key: 'stalePriceDays', label: 'عمر السعر قبل التحذير', desc: 'عدد الأيام قبل اعتبار السعر قديمًا', unit: 'يوم', min: 1 },
  { key: 'drawdownWarnPct', label: 'تحذير التراجع من القمة', desc: 'تنبيه عند التراجع من أعلى صافي ثروة مسجل', unit: '%', min: 1, max: 100 },
  { key: 'drawdownCriticalPct', label: 'تراجع حرج من القمة', desc: 'تنبيه حرج عند تجاوز هذا الحد', unit: '%', min: 1, max: 100 },
  { key: 'minCashReserve', label: 'حد نقدي أدنى', desc: 'تنبيه إذا نزلت السيولة عن هذا المبلغ', unit: 'EGP', min: 0, step: 100 },
]

const PLAN_FIELDS: { key: keyof SettingsType; label: string; unit: string }[] = [
  { key: 'monthlyInvestPlan', label: 'المساهمة الشهرية للاستثمار', unit: 'EGP' },
  { key: 'monthlyEmergencyPlan', label: 'الادخار الشهري للطوارئ', unit: 'EGP' },
  { key: 'emergencyTarget', label: 'هدف صندوق الطوارئ', unit: 'EGP' },
]

export default function Settings() {
  const { user, signOut } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [local, setLocal] = useState<SettingsType>(DEFAULT_SETTINGS)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('profiles').select('settings, updated_at').single()
      if (data?.settings) {
        setLocal({ ...DEFAULT_SETTINGS, ...(data.settings as Partial<SettingsType>) })
      }
      if (data?.updated_at) setSavedAt(data.updated_at)
      setLoading(false)
    })()
  }, [])

  const saveSettings = async () => {
    if (!user) return
    setSaving(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({ id: user.id, settings: local, updated_at: new Date().toISOString() })
      if (error) throw error
      setSavedAt(new Date().toISOString())
      toast('تم حفظ الإعدادات')
    } catch (e: any) {
      alert(e.message)
    } finally {
      setSaving(false)
    }
  }

  const updateField = <K extends keyof SettingsType>(key: K, value: string) => {
    const num = Number(value)
    if (Number.isNaN(num)) return
    setLocal(s => ({ ...s, [key]: num }))
  }

  // ===== Export/Import =====
  const exportJSON = async () => {
    try {
      const [acc, ast, tx, deb, gl, sn] = await Promise.all([
        supabase.from('accounts').select('*'),
        supabase.from('assets').select('*'),
        supabase.from('transactions').select('*'),
        supabase.from('debts').select('*'),
        supabase.from('goals').select('*'),
        supabase.from('snapshots').select('*'),
      ])
      const backup = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        settings: local,
        accounts: acc.data || [],
        assets: ast.data || [],
        transactions: tx.data || [],
        debts: deb.data || [],
        goals: gl.data || [],
        snapshots: sn.data || [],
      }
      downloadBlob(
        JSON.stringify(backup, null, 2),
        `finance-os-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      )
      toast('تم تصدير النسخة الاحتياطية')
    } catch (e: any) {
      alert('فشل التصدير: ' + e.message)
    }
  }

  const exportCSV = async (kind: 'assets' | 'transactions' | 'accounts' | 'debts') => {
    const { data } = await supabase.from(kind).select('*')
    if (!data || data.length === 0) return toast('لا توجد بيانات للتصدير', true)
    const csv = toCSV(data)
    downloadBlob(csv, `${kind}-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8')
    toast('تم تصدير CSV')
  }

  const handleImport = async (file: File) => {
    if (!confirm('⚠️ سيتم استبدال جميع بياناتك الحالية بالنسخة المستوردة. هل أنت متأكد؟')) {
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    setImporting(true)
    try {
      const text = await file.text()
      const backup = JSON.parse(text)
      if (!user) throw new Error('غير مسجل')
      if (!backup.accounts || !backup.assets) throw new Error('ملف غير صالح')

      // حذف البيانات الحالية
      await Promise.all([
        supabase.from('transactions').delete().eq('user_id', user.id),
        supabase.from('snapshots').delete().eq('user_id', user.id),
        supabase.from('goals').delete().eq('user_id', user.id),
        supabase.from('debts').delete().eq('user_id', user.id),
        supabase.from('assets').delete().eq('user_id', user.id),
        supabase.from('accounts').delete().eq('user_id', user.id),
      ])

      // إعادة الإدخال مع user_id الحالي (وإبقاء ID الأصلي)
      const injectUser = (rows: any[]) => rows.map(r => ({ ...r, user_id: user.id }))

      if (backup.accounts?.length) await supabase.from('accounts').insert(injectUser(backup.accounts))
      if (backup.assets?.length) await supabase.from('assets').insert(injectUser(backup.assets))
      if (backup.transactions?.length) await supabase.from('transactions').insert(injectUser(backup.transactions))
      if (backup.debts?.length) await supabase.from('debts').insert(injectUser(backup.debts))
      if (backup.goals?.length) await supabase.from('goals').insert(injectUser(backup.goals))
      if (backup.snapshots?.length) await supabase.from('snapshots').insert(injectUser(backup.snapshots))
      if (backup.settings) {
        await supabase.from('profiles').upsert({ id: user.id, settings: backup.settings })
        setLocal({ ...DEFAULT_SETTINGS, ...backup.settings })
      }

      toast('تم الاستيراد بنجاح — أعد تحميل الصفحة')
      setTimeout(() => window.location.reload(), 1500)
    } catch (e: any) {
      alert('فشل الاستيراد: ' + e.message)
    } finally {
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const resetAllData = async () => {
    if (!user) return
    const confirmText = prompt(
      '⚠️ سيتم حذف جميع بياناتك نهائيًا (حسابات، أصول، عمليات، ديون، أهداف، لقطات).\n\nاكتب "حذف" للمتابعة:'
    )
    if (confirmText !== 'حذف') return
    setResetting(true)
    try {
      await Promise.all([
        supabase.from('transactions').delete().eq('user_id', user.id),
        supabase.from('snapshots').delete().eq('user_id', user.id),
        supabase.from('goals').delete().eq('user_id', user.id),
        supabase.from('debts').delete().eq('user_id', user.id),
        supabase.from('assets').delete().eq('user_id', user.id),
        supabase.from('accounts').delete().eq('user_id', user.id),
      ])
      toast('تم حذف جميع البيانات')
      setTimeout(() => window.location.reload(), 1200)
    } catch (e: any) {
      alert(e.message)
    } finally {
      setResetting(false)
    }
  }

  if (loading) return <div className="text-center py-20 text-slate-400">جاري التحميل...</div>

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">الإعدادات</h1>
        <p className="text-slate-500 text-sm mt-1">تحكم في قواعد التحذير، البيانات، والحساب</p>
      </div>

      {/* الحساب */}
      <Section title="الحساب" icon={User}>
        <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">البريد الإلكتروني</p>
            <p className="font-medium text-slate-900 mt-0.5">{user?.email}</p>
          </div>
          <button onClick={() => signOut()}
            className="px-3 py-2 rounded-xl bg-red-50 text-red-600 text-sm font-medium flex items-center gap-2 hover:bg-red-100 transition">
            <LogOut className="w-4 h-4" /> خروج
          </button>
        </div>
      </Section>

      {/* قواعد التحذير */}
      <Section
        title="قواعد التحذير"
        icon={AlertTriangle}
        action={
          <button onClick={saveSettings} disabled={saving}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ
          </button>
        }
      >
        <p className="text-xs text-slate-500 mb-4">
          القواعد ثابتة وشفافة — لا توجد توصيات AI. رفع حد التحذير لا يقلل المخاطر، بل يؤخر ظهور التنبيه فقط.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {RULE_FIELDS.map(f => {
            const value = local[f.key] as number
            return (
              <div key={f.key} className="bg-slate-50 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0 flex-1">
                    <label className="block text-xs font-bold text-slate-700">{f.label}</label>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{f.desc}</p>
                  </div>
                  <span className="text-xs font-bold text-slate-900 whitespace-nowrap">
                    {f.unit === 'EGP' ? money(value) : `${value} ${f.unit}`}
                  </span>
                </div>
                <input
                  type="number" value={value} min={f.min} max={f.max} step={f.step || 1}
                  onChange={e => updateField(f.key, e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                />
              </div>
            )
          })}
        </div>
        {savedAt && (
          <p className="text-[10px] text-slate-400 mt-3 text-center">
            آخر حفظ: {new Date(savedAt).toLocaleString('ar-EG')}
          </p>
        )}
      </Section>

      {/* خطة الادخار */}
      <Section title="خطة الادخار الشهرية" icon={SI}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PLAN_FIELDS.map(f => (
            <div key={f.key}>
              <label className="block text-xs font-bold text-slate-600 mb-1">{f.label}</label>
              <div className="relative">
                <input
                  type="number" min={0} step={100}
                  value={local[f.key] as number}
                  onChange={e => updateField(f.key, e.target.value)}
                  className="w-full px-3 py-2 pl-14 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-400">ج.م</span>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-3">
          💡 هذه القيم تنظيمية تظهر في لوحة التحكم فقط، ولا تنفذ تحويلات تلقائية.
        </p>
      </Section>

      {/* البيانات والنسخ الاحتياطي */}
      <Section title="البيانات والنسخ الاحتياطي" icon={Shield}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button onClick={exportJSON}
            className="p-4 rounded-xl border-2 border-slate-200 hover:border-blue-400 hover:bg-blue-50 transition text-right flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
              <FileJson className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-sm">نسخة احتياطية كاملة (JSON)</p>
              <p className="text-xs text-slate-500 mt-0.5">كل البيانات + الإعدادات</p>
            </div>
          </button>

          <button onClick={() => fileInputRef.current?.click()} disabled={importing}
            className="p-4 rounded-xl border-2 border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 transition text-right flex items-center gap-3 disabled:opacity-50">
            <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center shrink-0">
              {importing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            </div>
            <div>
              <p className="font-bold text-slate-900 text-sm">استيراد نسخة احتياطية</p>
              <p className="text-xs text-slate-500 mt-0.5">استعادة كاملة من ملف JSON</p>
            </div>
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept=".json,application/json"
          onChange={e => e.target.files?.[0] && handleImport(e.target.files[0])} className="hidden" />

        <div className="mt-4">
          <p className="text-xs font-bold text-slate-600 mb-2">تصدير CSV (للتحليل الخارجي)</p>
          <div className="flex flex-wrap gap-2">
            {([
              ['assets', 'الأصول'],
              ['transactions', 'العمليات'],
              ['accounts', 'الحسابات'],
              ['debts', 'الديون'],
            ] as const).map(([k, label]) => (
              <button key={k} onClick={() => exportCSV(k)}
                className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* منطقة الخطر */}
      <Section title="منطقة الخطر" icon={Trash2} danger>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-red-800 text-sm">حذف جميع البيانات</p>
              <p className="text-xs text-red-600 mt-1 leading-relaxed">
                سيتم حذف كل شيء: الحسابات، الأصول، العمليات، الديون، الأهداف، واللقطات.
                الإعدادات وقواعد التحذير ستبقى. لا يمكن التراجع.
              </p>
              <button onClick={resetAllData} disabled={resetting}
                className="mt-3 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50">
                {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                حذف كل البيانات
              </button>
            </div>
          </div>
        </div>
      </Section>

      <p className="text-center text-[11px] text-slate-400">
        🔒 جميع البيانات محفوظة في حسابك على Supabase، محمية عبر Row Level Security — لا يمكن لأحد غيرك الوصول إليها.
      </p>
    </div>
  )
}

function Section({ title, icon: Icon, children, action, danger }: {
  title: string; icon: any; children: React.ReactNode; action?: React.ReactNode; danger?: boolean
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${danger ? 'text-red-500' : 'text-slate-400'}`} />
          <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function toCSV(rows: Record<string, any>[]): string {
  if (rows.length === 0) return ''
  const headers = Object.keys(rows[0])
  const escape = (v: any) => {
    const s = v === null || v === undefined ? '' : String(v)
    return `"${s.replace(/"/g, '""')}"`
  }
  return '\ufeff' + [headers.join(','), ...rows.map(r => headers.map(h => escape(r[h])).join(','))].join('\r\n')
}

function toast(msg: string, error = false) {
  const el = document.createElement('div')
  el.textContent = msg
  el.style.cssText = `position:fixed;bottom:20px;left:20px;z-index:9999;padding:12px 18px;border-radius:12px;font-family:Cairo,sans-serif;font-size:13px;color:#fff;background:${error ? '#dc2626' : '#0f172a'};box-shadow:0 10px 40px rgba(0,0,0,.2);opacity:0;transform:translateY(10px);transition:.25s`
  document.body.appendChild(el)
  requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)' })
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300) }, 2600)
}
