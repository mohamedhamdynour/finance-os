import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { money, dateFmt } from '../lib/finance/logic'
import type { Debt, Account } from '../lib/finance/types'
import { Plus, Pencil, Trash2, CheckCircle2, AlertCircle, ArrowDownRight, ArrowUpRight, CalendarClock } from 'lucide-react'
import { Input, SelectInput, Textarea, Modal, FormActions } from '../components/ui/FormFields'

export default function Debts() {
  const [debts, setDebts] = useState<Debt[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState<Debt | null>(null)
  const [paymentFor, setPaymentFor] = useState<Debt | null>(null)

  const load = async () => {
    setLoading(true)
    const [d, a] = await Promise.all([
      supabase.from('debts').select('*').order('created_at', { ascending: false }),
      supabase.from('accounts').select('*'),
    ])
    setDebts((d.data as Debt[]) || [])
    setAccounts((a.data as Account[]) || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const owed = debts.filter(d => d.kind === 'owed').reduce((s, d) => s + Number(d.remaining), 0)
  const receivable = debts.filter(d => d.kind === 'receivable').reduce((s, d) => s + Number(d.remaining), 0)
  const net = owed - receivable
  const upcoming = debts.filter(d => {
    if (!d.due_date || Number(d.remaining) <= 0) return false
    const days = Math.ceil((new Date(d.due_date + 'T12:00:00').getTime() - Date.now()) / 86400000)
    return days >= 0 && days <= 7
  }).length

  const handleDelete = async (d: Debt) => {
    if (!confirm(`حذف "${d.name}"؟`)) return
    const { error } = await supabase.from('debts').delete().eq('id', d.id)
    if (error) return alert(error.message)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">الديون والالتزامات</h1>
          <p className="text-slate-500 text-sm mt-1">سجل منفصل لما عليك وما لك، مع تاريخ الاستحقاق</p>
        </div>
        <button onClick={() => { setEditing(null); setEditOpen(true) }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium shadow-lg shadow-blue-600/20">
          <Plus className="w-4 h-4" /> إضافة التزام
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi icon={ArrowDownRight} color="red" label="الديون عليك" value={money(owed)} />
        <Kpi icon={ArrowUpRight} color="emerald" label="مبالغ لك" value={money(receivable)} />
        <Kpi icon={AlertCircle} color="amber" label="الصافي" value={money(net)} />
        <Kpi icon={CalendarClock} color="violet" label="استحقاقات خلال 7 أيام" value={String(upcoming)} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="p-4 font-medium">الوصف</th>
                <th className="p-4 font-medium">النوع</th>
                <th className="p-4 font-medium">الأصلي</th>
                <th className="p-4 font-medium">المتبقي</th>
                <th className="p-4 font-medium">الاستحقاق</th>
                <th className="p-4 font-medium">القسط</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading && <tr><td colSpan={7} className="p-8 text-center text-slate-400">جاري التحميل...</td></tr>}
              {!loading && debts.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400 text-sm">لا توجد ديون أو مستحقات مسجلة</td></tr>
              )}
              {debts.map(d => {
                const days = d.due_date ? Math.ceil((new Date(d.due_date + 'T12:00:00').getTime() - Date.now()) / 86400000) : null
                const overdue = days !== null && days < 0 && Number(d.remaining) > 0
                const soon = days !== null && days >= 0 && days <= 7 && Number(d.remaining) > 0
                return (
                  <tr key={d.id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <div className="font-medium text-slate-900">{d.name}</div>
                      {d.notes && <div className="text-xs text-slate-400 truncate max-w-[200px]">{d.notes}</div>}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-[11px] font-bold ${
                        d.kind === 'owed' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                      }`}>
                        {d.kind === 'owed' ? 'عليك' : 'لك'}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600">{money(d.original)}</td>
                    <td className="p-4 font-bold text-slate-900">{money(d.remaining)}</td>
                    <td className="p-4">
                      <div className={overdue ? 'text-red-600 font-medium' : soon ? 'text-amber-600 font-medium' : 'text-slate-600'}>
                        {dateFmt(d.due_date)}
                      </div>
                      {days !== null && Number(d.remaining) > 0 && (
                        <div className="text-[10px] text-slate-400">
                          {days < 0 ? `متأخر ${Math.abs(days)} يوم` : days === 0 ? 'اليوم' : `خلال ${days} يوم`}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-slate-600">{money(d.monthly_payment)}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 justify-end">
                        {Number(d.remaining) > 0 && (
                          <button onClick={() => setPaymentFor(d)}
                            className="px-2 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {d.kind === 'owed' ? 'سداد' : 'تحصيل'}
                          </button>
                        )}
                        <button onClick={() => { setEditing(d); setEditOpen(true) }}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(d)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editOpen && (
        <DebtModal debt={editing} onClose={() => setEditOpen(false)}
          onSaved={() => { setEditOpen(false); load() }} />
      )}
      {paymentFor && (
        <PaymentModal debt={paymentFor} accounts={accounts} onClose={() => setPaymentFor(null)}
          onSaved={() => { setPaymentFor(null); load() }} />
      )}
    </div>
  )
}

function DebtModal({ debt, onClose, onSaved }: {
  debt: Debt | null; onClose: () => void; onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: debt?.name || '', kind: debt?.kind || 'owed',
    original: debt?.original?.toString() || '', remaining: debt?.remaining?.toString() || '',
    due_date: debt?.due_date || '', monthly_payment: debt?.monthly_payment?.toString() || '0',
    notes: debt?.notes || '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr(null)
    try {
      if (!form.name.trim()) throw new Error('اكتب وصف الدين')
      const orig = Number(form.original), rem = Number(form.remaining)
      if (orig <= 0) throw new Error('القيمة الأصلية يجب أن تكون أكبر من صفر')
      if (rem < 0) throw new Error('المتبقي لا يمكن أن يكون سالباً')
      if (rem > orig) throw new Error('المتبقي لا يمكن أن يتجاوز القيمة الأصلية')
      const payload = {
        name: form.name.trim(), kind: form.kind, original: orig, remaining: rem,
        due_date: form.due_date || null, monthly_payment: Number(form.monthly_payment) || 0,
        notes: form.notes || null,
      }
      if (debt) {
        const { error } = await supabase.from('debts').update(payload).eq('id', debt.id)
        if (error) throw error
      } else {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('غير مسجل')
        const { error } = await supabase.from('debts').insert({ ...payload, user_id: user.id })
        if (error) throw error
      }
      onSaved()
    } catch (e: any) { setErr(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title={debt ? 'تعديل دين' : 'إضافة دين / مستحق'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="p-5 space-y-3">
          {err && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{err}</div>}
          <Input label="الوصف" value={form.name} onChange={v => set('name', v)} required />
          <SelectInput label="النوع" value={form.kind} onChange={v => set('kind', v)}
            options={[{ v: 'owed', l: 'التزام عليّ' }, { v: 'receivable', l: 'مبلغ لي / مستحق' }]} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="القيمة الأصلية" type="number" step="0.01" value={form.original} onChange={v => set('original', v)} required />
            <Input label="المتبقي" type="number" step="0.01" value={form.remaining} onChange={v => set('remaining', v)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="تاريخ الاستحقاق" type="date" value={form.due_date} onChange={v => set('due_date', v)} />
            <Input label="القسط الشهري" type="number" step="0.01" value={form.monthly_payment} onChange={v => set('monthly_payment', v)} />
          </div>
          <Textarea label="ملاحظات" value={form.notes} onChange={v => set('notes', v)} />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={debt ? 'حفظ التعديلات' : 'إضافة'} />
      </form>
    </Modal>
  )
}

function PaymentModal({ debt, accounts, onClose, onSaved }: {
  debt: Debt; accounts: Account[]; onClose: () => void; onSaved: () => void
}) {
  const [amount, setAmount] = useState(String(Math.min(Number(debt.remaining), Number(debt.monthly_payment) || Number(debt.remaining))))
  const [accountId, setAccountId] = useState(accounts[0]?.id || '')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr(null)
    try {
      if (!accountId) throw new Error('أضف حساباً نقدياً أولاً من صفحة الحسابات')
      const amt = Number(amount)
      if (amt <= 0) throw new Error('المبلغ يجب أن يكون موجباً')
      if (amt > Number(debt.remaining)) throw new Error('المبلغ أكبر من المتبقي')
      const { error } = await supabase.rpc('record_debt_payment', {
        p_debt_id: debt.id, p_account_id: accountId,
        p_amount: amt, p_date: date, p_notes: notes || null,
      })
      if (error) throw error
      onSaved()
    } catch (e: any) { setErr(e.message) } finally { setSaving(false) }
  }

  const accountOptions = accounts.map(a => ({ v: a.id, l: `${a.name} — ${money(a.balance)}` }))

  return (
    <Modal title={debt.kind === 'owed' ? 'تسجيل سداد' : 'تسجيل تحصيل'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="p-5 space-y-3">
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs text-slate-500">الدين</p>
            <p className="font-bold text-slate-900">{debt.name}</p>
            <p className="text-xs text-slate-500 mt-1">المتبقي: <span className="font-bold text-slate-700">{money(debt.remaining)}</span></p>
          </div>
          {err && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{err}</div>}
          {accounts.length === 0 && (
            <div className="bg-amber-50 text-amber-700 p-3 rounded-lg text-sm">
              ⚠️ أضف حساباً نقدياً أولاً من صفحة الحسابات لتسجيل السداد.
            </div>
          )}
          <Input label="المبلغ" type="number" step="0.01" value={amount} onChange={setAmount} required />
          <SelectInput label="الحساب النقدي" value={accountId} onChange={setAccountId} options={accountOptions} />
          <Input label="التاريخ" type="date" value={date} onChange={setDate} required />
          <Input label="ملاحظات" value={notes} onChange={setNotes} />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitDisabled={accounts.length === 0}
          submitLabel={debt.kind === 'owed' ? 'تسجيل السداد' : 'تسجيل التحصيل'} />
      </form>
    </Modal>
  )
}

function Kpi({ icon: Icon, label, value, color }: {
  icon: any; label: string; value: string; color: 'red' | 'emerald' | 'amber' | 'violet'
}) {
  const map = {
    red: 'bg-red-50 text-red-600', emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600', violet: 'bg-violet-50 text-violet-600',
  }
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${map[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-slate-500 text-xs">{label}</p>
        <p className="text-lg font-bold text-slate-900 truncate">{value}</p>
      </div>
    </div>
  )
}
