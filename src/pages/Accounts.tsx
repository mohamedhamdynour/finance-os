import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { money, percent } from '../lib/finance/logic'
import type { Account } from '../lib/finance/types'
import { Plus, Wallet, Landmark, AlertTriangle, Pencil, Trash2 } from 'lucide-react'
import { Input, SelectInput, Textarea, Modal, FormActions } from '../components/ui/FormFields'

const TYPE_LABELS: Record<string, string> = {
  cash: 'نقدي / كاش', bank: 'حساب بنكي', brokerage: 'حساب وسيط', wallet: 'محفظة إلكترونية',
}

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Account | null>(null)

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('accounts').select('*').order('created_at', { ascending: false })
    setAccounts((data as Account[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const totalCash = accounts.reduce((s, a) => s + Number(a.balance), 0)
  const belowMin = accounts.filter(a => a.min_balance > 0 && a.balance < a.min_balance).length
  const totalMin = accounts.reduce((s, a) => s + Number(a.min_balance), 0)

  const handleDelete = async (a: Account) => {
    if (!confirm(`حذف الحساب "${a.name}"؟ سيتم فصل العمليات المرتبطة به.`)) return
    const { error } = await supabase.from('accounts').delete().eq('id', a.id)
    if (error) return alert(error.message)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">الحسابات والسيولة</h1>
          <p className="text-slate-500 text-sm mt-1">أرصدة الحسابات النقدية وحدود السيولة الدنيا</p>
        </div>
        <button onClick={() => { setEditing(null); setModalOpen(true) }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium shadow-lg shadow-blue-600/20">
          <Plus className="w-4 h-4" /> حساب جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard icon={Wallet} color="blue" label="إجمالي السيولة" value={money(totalCash)} />
        <KpiCard icon={Landmark} color="violet" label="عدد الحسابات" value={String(accounts.length)} />
        <KpiCard icon={AlertTriangle} color={belowMin > 0 ? 'amber' : 'emerald'}
          label="حسابات أقل من الحد الأدنى" value={String(belowMin)}
          sub={`حد إجمالي: ${money(totalMin)}`} />
      </div>

      {loading && <div className="text-center py-10 text-slate-400">جاري التحميل...</div>}

      {!loading && accounts.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Wallet className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm mb-4">لا توجد حسابات مسجلة بعد</p>
          <button onClick={() => { setEditing(null); setModalOpen(true) }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium">
            إضافة أول حساب
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {accounts.map(a => {
          const ratio = a.min_balance > 0 ? Math.min((a.balance / a.min_balance) * 100, 100) : 100
          const isBelow = a.min_balance > 0 && a.balance < a.min_balance
          const isNeg = a.balance < 0
          return (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-2 ${
                    isNeg ? 'bg-red-50 text-red-600' : isBelow ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'
                  }`}>
                    {TYPE_LABELS[a.type] || a.type}
                  </span>
                  <h3 className="font-bold text-slate-900">{a.name}</h3>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditing(a); setModalOpen(true) }}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(a)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className={`text-2xl font-black ${isNeg ? 'text-red-600' : 'text-slate-900'}`}>
                {money(a.balance)}
              </p>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>الحد الأدنى {money(a.min_balance)}</span>
                  <span>{percent(ratio)}</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${
                    isBelow ? 'bg-amber-500' : 'bg-emerald-500'
                  }`} style={{ width: `${ratio}%` }} />
                </div>
              </div>

              {a.notes && <p className="mt-3 text-xs text-slate-400 truncate">{a.notes}</p>}
            </div>
          )
        })}
      </div>

      <p className="text-xs text-slate-400 text-center">
        💡 لإيداع أو سحب، استخدم صفحة <span className="font-medium">سجل العمليات</span> لتسجيل الحركة في دفتر الأستاذ.
      </p>

      {modalOpen && (
        <AccountModal
          account={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); load() }}
        />
      )}
    </div>
  )
}

function AccountModal({ account, onClose, onSaved }: {
  account: Account | null; onClose: () => void; onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: account?.name || '',
    type: account?.type || 'bank',
    balance: account?.balance?.toString() || '0',
    min_balance: account?.min_balance?.toString() || '0',
    currency: account?.currency || 'EGP',
    notes: account?.notes || '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr(null)
    try {
      if (!form.name.trim()) throw new Error('اكتب اسم الحساب')
      const payload = {
        name: form.name.trim(), type: form.type,
        balance: Number(form.balance), min_balance: Number(form.min_balance),
        currency: form.currency.toUpperCase(), notes: form.notes || null,
      }
      if (account) {
        const { error } = await supabase.from('accounts').update(payload).eq('id', account.id)
        if (error) throw error
      } else {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('غير مسجل')
        const { error } = await supabase.from('accounts').insert({ ...payload, user_id: user.id })
        if (error) throw error
      }
      onSaved()
    } catch (e: any) { setErr(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title={account ? 'تعديل الحساب' : 'إضافة حساب'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="p-5 space-y-3">
          {err && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{err}</div>}
          <Input label="اسم الحساب" value={form.name} onChange={v => set('name', v)} required />
          <SelectInput label="نوع الحساب" value={form.type} onChange={v => set('type', v)}
            options={[
              { v: 'bank', l: 'حساب بنكي' }, { v: 'cash', l: 'نقدي / كاش' },
              { v: 'brokerage', l: 'حساب وسيط' }, { v: 'wallet', l: 'محفظة إلكترونية' },
            ]} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="الرصيد الحالي" type="number" step="0.01" value={form.balance} onChange={v => set('balance', v)} required />
            <Input label="الحد الأدنى" type="number" step="0.01" value={form.min_balance} onChange={v => set('min_balance', v)} />
          </div>
          <Input label="العملة" value={form.currency} onChange={v => set('currency', v)} />
          <Textarea label="ملاحظات" value={form.notes} onChange={v => set('notes', v)} />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={account ? 'حفظ التعديلات' : 'إضافة'} />
      </form>
    </Modal>
  )
}

function KpiCard({ icon: Icon, label, value, sub, color }: {
  icon: any; label: string; value: string; sub?: string
  color: 'blue' | 'violet' | 'amber' | 'emerald' | 'red'
}) {
  const map = {
    blue: 'bg-blue-50 text-blue-600', violet: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600', emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
  }
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${map[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-slate-500 text-xs">{label}</p>
        <p className="text-lg font-bold text-slate-900 truncate">{value}</p>
        {sub && <p className="text-xs text-slate-400 truncate">{sub}</p>}
      </div>
    </div>
  )
}
