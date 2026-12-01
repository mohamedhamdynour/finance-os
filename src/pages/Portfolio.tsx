import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { assetValue, assetPnl, assetPnlPct, money, number, percent, weightOf, assetTypeLabel } from '../lib/finance/logic'
import type { Asset } from '../lib/finance/types'
import { Plus, X, Loader2 } from 'lucide-react'

export default function Portfolio() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Asset | null>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('assets').select('*').order('created_at', { ascending: false })
    setAssets((data as Asset[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">الأصول والاستثمارات</h1>
          <p className="text-slate-500 text-sm mt-1">سجل مركزي لجميع مراكزك الاستثمارية</p>
        </div>
        <button onClick={() => { setEditing(null); setShowModal(true) }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium shadow-lg shadow-blue-600/20">
          <Plus className="w-4 h-4" /> إضافة أصل
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="p-4 font-medium">الأصل</th>
                <th className="p-4 font-medium">النوع</th>
                <th className="p-4 font-medium">الكمية</th>
                <th className="p-4 font-medium">متوسط التكلفة</th>
                <th className="p-4 font-medium">آخر سعر</th>
                <th className="p-4 font-medium">القيمة السوقية</th>
                <th className="p-4 font-medium">ربح / خسارة</th>
                <th className="p-4 font-medium">الوزن</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading && <tr><td colSpan={9} className="p-8 text-center text-slate-400">جاري التحميل...</td></tr>}
              {!loading && assets.length === 0 && (
                <tr><td colSpan={9} className="p-8 text-center text-slate-400 text-sm">
                  لا توجد أصول مسجلة. أضف أصلًا للبدء.
                </td></tr>
              )}
              {assets.map(a => {
                const pnl = assetPnl(a)
                return (
                  <tr key={a.id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <div className="font-medium text-slate-900">{a.name}</div>
                      <div className="text-xs text-slate-400">{a.symbol || ''} {a.sector ? `· ${a.sector}` : ''}</div>
                    </td>
                    <td className="p-4 text-slate-600">{assetTypeLabel(a.type)}</td>
                    <td className="p-4 text-slate-600">{number(a.quantity)} {a.unit}</td>
                    <td className="p-4 text-slate-600">{money(a.avg_cost)}</td>
                    <td className="p-4 text-slate-600">{money(a.current_price)}</td>
                    <td className="p-4 font-medium">{money(assetValue(a))}</td>
                    <td className={`p-4 font-medium ${pnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {pnl >= 0 ? '+' : ''}{money(pnl)} <span className="text-xs opacity-70">({percent(assetPnlPct(a))})</span>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-1 rounded-full text-xs bg-slate-100 text-slate-700">{percent(weightOf(a, assets))}</span>
                    </td>
                    <td className="p-4">
                      <button onClick={() => { setEditing(a); setShowModal(true) }}
                        className="text-blue-600 hover:text-blue-700 text-xs font-medium">تعديل</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <AssetModal asset={editing} onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); load() }} />
      )}
    </div>
  )
}

function AssetModal({ asset, onClose, onSaved }: { asset: Asset | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: asset?.name || '', symbol: asset?.symbol || '', type: asset?.type || 'stock',
    sector: asset?.sector || '', quantity: asset?.quantity?.toString() || '',
    avg_cost: asset?.avg_cost?.toString() || '', current_price: asset?.current_price?.toString() || '',
    price_date: asset?.price_date || new Date().toISOString().slice(0, 10),
    unit: asset?.unit || 'سهم', purity: asset?.purity || '', notes: asset?.notes || '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr(null)
    try {
      const payload = {
        name: form.name, symbol: form.symbol.toUpperCase(), type: form.type, sector: form.sector,
        quantity: Number(form.quantity), avg_cost: Number(form.avg_cost),
        current_price: Number(form.current_price), price_date: form.price_date,
        unit: form.unit, purity: form.purity, notes: form.notes,
      }
      if (asset) {
        const { error } = await supabase.from('assets').update(payload).eq('id', asset.id)
        if (error) throw error
      } else {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('غير مسجل')
        const { error } = await supabase.from('assets').insert({ ...payload, user_id: user.id })
        if (error) throw error
      }
      onSaved()
    } catch (err: any) {
      setErr(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h3 className="font-bold">{asset ? 'تعديل أصل' : 'إضافة أصل جديد'}</h3>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-3">
          {err && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{err}</div>}
          <Input label="اسم الأصل" value={form.name} onChange={v => set('name', v)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="الرمز" value={form.symbol} onChange={v => set('symbol', v)} />
            <SelectInput label="النوع" value={form.type} onChange={v => set('type', v)}
              options={[{ v: 'stock', l: 'سهم' }, { v: 'fund', l: 'صندوق' }, { v: 'gold', l: 'ذهب' }, { v: 'certificate', l: 'شهادة' }, { v: 'other', l: 'أخرى' }]} />
          </div>
          <Input label="القطاع" value={form.sector} onChange={v => set('sector', v)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="الكمية" type="number" step="0.000001" value={form.quantity} onChange={v => set('quantity', v)} required />
            <Input label="الوحدة" value={form.unit} onChange={v => set('unit', v)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="متوسط التكلفة" type="number" step="0.000001" value={form.avg_cost} onChange={v => set('avg_cost', v)} required />
            <Input label="آخر سعر" type="number" step="0.000001" value={form.current_price} onChange={v => set('current_price', v)} required />
          </div>
          <Input label="تاريخ السعر" type="date" value={form.price_date} onChange={v => set('price_date', v)} required />
          {form.type === 'gold' && <Input label="العيار" value={form.purity} onChange={v => set('purity', v)} />}
        </div>
        <div className="p-5 border-t flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm bg-slate-100">إلغاء</button>
          <button type="submit" disabled={saving}
            className="px-4 py-2 rounded-xl text-sm bg-blue-600 text-white font-medium flex items-center gap-2 disabled:opacity-50">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} حفظ
          </button>
        </div>
      </form>
    </div>
  )
}

function Input({ label, value, onChange, type = 'text', required, step }: any) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input type={type} value={value} onChange={(e: any) => onChange(e.target.value)} required={required} step={step}
        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
    </div>
  )
}
function SelectInput({ label, value, onChange, options }: any) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <select value={value} onChange={(e: any) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
        {options.map((o: any) => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  )
}
