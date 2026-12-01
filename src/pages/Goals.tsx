import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { money, percent, dateFmt } from '../lib/finance/logic'
import type { Goal } from '../lib/finance/types'
import { Plus, Pencil, Trash2, Target, PiggyBank, Flag } from 'lucide-react'
import { Input, SelectInput, Textarea, Modal, FormActions } from '../components/ui/FormFields'

const KIND_LABELS: Record<string, { label: string; color: string }> = {
  emergency: { label: 'طوارئ', color: 'bg-amber-50 text-amber-700' },
  car: { label: 'سيارة', color: 'bg-blue-50 text-blue-700' },
  property: { label: 'عقار', color: 'bg-violet-50 text-violet-700' },
  other: { label: 'هدف آخر', color: 'bg-slate-100 text-slate-700' },
}

export default function Goals() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)
  const [contributeFor, setContributeFor] = useState<Goal | null>(null)

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('goals').select('*').order('created_at', { ascending: false })
    setGoals((data as Goal[]) || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const totalTarget = goals.reduce((s, g) => s + Number(g.target), 0)
  const totalCurrent = goals.reduce((s, g) => s + Number(g.current), 0)
  const overallPct = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0

  const handleDelete = async (g: Goal) => {
    if (!confirm(`حذف هدف "${g.name}"؟`)) return
    const { error } = await supabase.from('goals').delete().eq('id', g.id)
    if (error) return alert(error.message)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">الأهداف والادخار</h1>
          <p className="text-slate-500 text-sm mt-1">متابعة الأهداف والمساهمات المخططة</p>
        </div>
        <button onClick={() => { setEditing(null); setEditOpen(true) }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium shadow-lg shadow-blue-600/20">
          <Plus className="w-4 h-4" /> هدف جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Kpi icon={Target} color="blue" label="عدد الأهداف" value={String(goals.length)} />
        <Kpi icon={PiggyBank} color="emerald" label="إجمالي المدخر" value={money(totalCurrent)} />
        <Kpi icon={Flag} color="violet" label="الإنجاز الكلي" value={percent(overallPct)} sub={`من ${money(totalTarget)}`} />
      </div>

      {loading && <div className="text-center py-10 text-slate-400">جاري التحميل...</div>}

      {!loading && goals.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Target className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm mb-4">لا توجد أهداف مسجلة بعد</p>
          <button onClick={() => { setEditing(null); setEditOpen(true) }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium">
            إضافة أول هدف
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {goals.map(g => {
          const pct = Math.min((Number(g.current) / Math.max(1, Number(g.target))) * 100, 100)
          const kindInfo = KIND_LABELS[g.kind] || KIND_LABELS.other
          const done = Number(g.current) >= Number(g.target)
          return (
            <div key={g.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="min-w-0 flex-1">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-2 ${kindInfo.color}`}>
                    {kindInfo.label}
                  </span>
                  <h3 className="font-bold text-slate-900 truncate">{g.name}</h3>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => { setEditing(g); setEditOpen(true) }}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(g)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between mb-1">
                <p className="text-2xl font-black text-slate-900">{money(g.current)}</p>
                <span className={`text-sm font-bold ${done ? 'text-emerald-600' : 'text-slate-500'}`}>{percent(pct)}</span>
              </div>
              <p className="text-xs text-slate-500 mb-2">من أصل {money(g.target)}</p>

              <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
                <div className={`h-full rounded-full transition-all ${
                  done ? 'bg-gradient-to-l from-emerald-500 to-emerald-400' : 'bg-gradient-to-l from-blue-500 to-violet-500'
                }`} style={{ width: `${pct}%` }} />
              </div>

              <div className="flex justify-between text-[11px] text-slate-500 mb-3">
                <span>📅 {g.target_date ? dateFmt(g.target_date) : 'بدون تاريخ'}</span>
                <span>💵 {money(g.monthly_contribution)}/شهر</span>
              </div>

              <button onClick={() => setContributeFor(g)} disabled={done}
                className="w-full py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> {done ? 'تم إنجاز الهدف ✓' : 'تسجيل ادخار'}
              </button>
            </div>
          )
        })}
      </div>

      <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs leading-relaxed">
        💡 صندوق الطوارئ منفصل عن رأس المال الاستثماري. المساهمات هنا تُسجل كتخصيص داخلي ولا تُضاف لقيمة صافي الثروة مباشرة لتجنب الاحتساب المزدوج.
      </div>

      {editOpen && (
        <GoalModal goal={editing} onClose={() => setEditOpen(false)}
          onSaved={() => { setEditOpen(false); load() }} />
      )}
      {contributeFor && (
        <ContributeModal goal={contributeFor} onClose={() => setContributeFor(null)}
          onSaved={() => { setContributeFor(null); load() }} />
      )}
    </div>
  )
}

function GoalModal({ goal, onClose, onSaved }: {
  goal: Goal | null; onClose: () => void; onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: goal?.name || '', kind: goal?.kind || 'other',
    target: goal?.target?.toString() || '', current: goal?.current?.toString() || '0',
    target_date: goal?.target_date || '', monthly_contribution: goal?.monthly_contribution?.toString() || '0',
    notes: goal?.notes || '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr(null)
    try {
      if (!form.name.trim()) throw new Error('اكتب اسم الهدف')
      const tgt = Number(form.target), cur = Number(form.current)
      if (tgt <= 0) throw new Error('المبلغ المستهدف يجب أن يكون أكبر من صفر')
      if (cur < 0) throw new Error('المبلغ المدخر لا يمكن أن يكون سالباً')
      const payload = {
        name: form.name.trim(), kind: form.kind, target: tgt, current: cur,
        target_date: form.target_date || null, monthly_contribution: Number(form.monthly_contribution) || 0,
        notes: form.notes || null,
      }
      if (goal) {
        const { error } = await supabase.from('goals').update(payload).eq('id', goal.id)
        if (error) throw error
      } else {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('غير مسجل')
        const { error } = await supabase.from('goals').insert({ ...payload, user_id: user.id })
        if (error) throw error
      }
      onSaved()
    } catch (e: any) { setErr(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title={goal ? 'تعديل الهدف' : 'إضافة هدف'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="p-5 space-y-3">
          {err && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{err}</div>}
          <Input label="اسم الهدف" value={form.name} onChange={v => set('name', v)} required />
          <SelectInput label="النوع" value={form.kind} onChange={v => set('kind', v)}
            options={[
              { v: 'emergency', l: 'صندوق طوارئ' }, { v: 'car', l: 'شراء سيارة' },
              { v: 'property', l: 'عقار' }, { v: 'other', l: 'هدف آخر' },
            ]} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="المبلغ المستهدف" type="number" step="0.01" value={form.target} onChange={v => set('target', v)} required />
            <Input label="المدخر حالياً" type="number" step="0.01" value={form.current} onChange={v => set('current', v)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="التاريخ المستهدف" type="date" value={form.target_date} onChange={v => set('target_date', v)} />
            <Input label="المساهمة الشهرية" type="number" step="0.01" value={form.monthly_contribution} onChange={v => set('monthly_contribution', v)} />
          </div>
          <Textarea label="ملاحظات" value={form.notes} onChange={v => set('notes', v)} />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={goal ? 'حفظ التعديلات' : 'إضافة'} />
      </form>
    </Modal>
  )
}

function ContributeModal({ goal, onClose, onSaved }: {
  goal: Goal; onClose: () => void; onSaved: () => void
}) {
  const [amount, setAmount] = useState(goal.monthly_contribution?.toString() || '')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr(null)
    try {
      const amt = Number(amount)
      if (amt <= 0) throw new Error('أدخل مبلغاً موجباً')
      const { error } = await supabase.rpc('record_goal_contribution', {
        p_goal_id: goal.id, p_amount: amt, p_date: date, p_notes: notes || null,
      })
      if (error) throw error
      onSaved()
    } catch (e: any) { setErr(e.message) } finally { setSaving(false) }
  }

  const remaining = Number(goal.target) - Number(goal.current)

  return (
    <Modal title="تسجيل مساهمة في الهدف" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="p-5 space-y-3">
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs text-slate-500">الهدف</p>
            <p className="font-bold text-slate-900">{goal.name}</p>
            <p className="text-xs text-slate-500 mt-1">المتبقي: <span className="font-bold text-slate-700">{money(remaining)}</span></p>
          </div>
          {err && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{err}</div>}
          <Input label="المبلغ" type="number" step="0.01" value={amount} onChange={setAmount} required />
          <Input label="التاريخ" type="date" value={date} onChange={setDate} required />
          <Input label="ملاحظة" value={notes} onChange={setNotes} />
          <div className="bg-blue-50 text-blue-700 rounded-lg p-3 text-xs">
            ℹ️ هذه العملية تحدّث تقدم الهدف وتُسجل في دفتر العمليات. لا تُخصم من أي حساب نقدي تلقائياً — سجّل التحويل الفعلي بشكل منفصل عند تنفيذه.
          </div>
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel="تسجيل الادخار" />
      </form>
    </Modal>
  )
}

function Kpi({ icon: Icon, label, value, sub, color }: {
  icon: any; label: string; value: string; sub?: string; color: 'blue' | 'emerald' | 'violet'
}) {
  const map = {
    blue: 'bg-blue-50 text-blue-600', emerald: 'bg-emerald-50 text-emerald-600',
    violet: 'bg-violet-50 text-violet-600',
  }
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${map[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-slate-500 text-xs">{label}</p>
        <p className="text-lg font-bold text-slate-900 truncate">{value}</p>
        {sub && <p className="text-xs text-slate-400">{sub}</p>}
      </div>
    </div>
  )
}
