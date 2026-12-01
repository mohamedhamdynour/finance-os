import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { money, dateFmt, txLabel } from '../lib/finance/logic'
import type { Transaction, Asset, Account } from '../lib/finance/types'
import { Plus, X, Loader2 } from 'lucide-react'

const today = () => new Date().toISOString().slice(0, 10)

export default function Transactions() {
  const [list, setList] = useState<Transaction[]>([])
  const [assets, setAssets] = useState<Asset[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const [t, a, ac] = await Promise.all([
      supabase.from('transactions').select('*').order('date', { ascending: false }),
      supabase.from('assets').select('*'),
      supabase.from('accounts').select('*'),
    ])
    setList((t.data as Transaction[]) || [])
    setAssets((a.data as Asset[]) || [])
    setAccounts((ac.data as Account[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">سجل العمليات</h1>
          <p className="text-slate-500 text-sm mt-1">كل حركة مالية قابلة للتتبع</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium shadow-lg shadow-blue-600/20 transition">
          <Plus className="w-4 h-4" /> عملية جديدة
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="p-4 font-medium">التاريخ</th>
                <th className="p-4 font-medium">النوع</th>
                <th className="p-4 font-medium">الكمية</th>
                <th className="p-4 font-medium">السعر</th>
                <th className="p-4 font-medium">القيمة</th>
                <th className="p-4 font-medium">أثر الكاش</th>
                <th className="p-4 font-medium">ربح محقق</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading && <tr><td colSpan={7} className="p-8 text-center text-slate-400">جاري التحميل...</td></tr>}
              {!loading && list.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-400">لا توجد عمليات مسجلة</td></tr>}
              {list.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/50">
                  <td className="p-4 text-slate-600">{dateFmt(t.date)}</td>
                  <td className="p-4"><span className="px-2 py-1 rounded-full text-xs bg-slate-100 text-slate-700">{txLabel(t.type)}</span></td>
                  <td className="p-4 text-slate-600">{t.quantity ?? '—'}</td>
                  <td className="p-4 text-slate-600">{t.price ? money(t.price) : '—'}</td>
                  <td className="p-4 font-medium">{money(t.amount)}</td>
                  <td className={`p-4 font-medium ${Number(t.cash_effect) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{money(t.cash_effect)}</td>
                  <td className="p-4 text-slate-600">{t.realized_pnl ? money(t.realized_pnl) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <NewTransactionModal
          assets={assets} accounts={accounts}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); load() }}
        />
      )}
    </div>
  )
}

function NewTransactionModal({ assets, accounts, onClose, onSaved }: {
  assets: Asset[]; accounts: Account[]; onClose: () => void; onSaved: () => void
}) {
  const [kind, setKind] = useState<'trade' | 'cash'>('trade')
  const [txType, setTxType] = useState('buy')
  const [assetId, setAssetId] = useState(assets[0]?.id || '')
  const [accountId, setAccountId] = useState(accounts[0]?.id || '')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')
  const [fees, setFees] = useState('0')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today())
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setErr(null)
    try {
      if (kind === 'trade') {
        const { error } = await supabase.rpc('record_trade', {
          p_type: txType, p_asset_id: assetId, p_account_id: accountId,
          p_quantity: Number(quantity), p_price: Number(price),
          p_fees: Number(fees || 0), p_date: date, p_notes: notes || null,
        })
        if (error) throw error
      } else {
        const { error } = await supabase.rpc('record_cash_movement', {
          p_type: txType, p_account_id: accountId,
          p_amount: Number(amount), p_date: date, p_notes: notes || null,
        })
        if (error) throw error
      }
      onSaved()
    } catch (err: any) {
      setErr(err.message || 'فشل الحفظ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">عملية مالية جديدة</h3>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-4">
          {err && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{err}</div>}

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setKind('trade'); setTxType('buy') }}
              className={`py-2 rounded-xl text-sm font-medium transition ${kind === 'trade' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
              شراء / بيع أصل
            </button>
            <button type="button" onClick={() => { setKind('cash'); setTxType('deposit') }}
              className={`py-2 rounded-xl text-sm font-medium transition ${kind === 'cash' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
              حركة نقدية
            </button>
          </div>

          {kind === 'trade' ? (
            <>
              <Select label="نوع العملية" value={txType} onChange={setTxType} options={[{ v: 'buy', l: 'شراء' }, { v: 'sell', l: 'بيع' }]} />
              <Select label="الأصل" value={assetId} onChange={setAssetId} options={assets.map(a => ({ v: a.id, l: `${a.symbol || ''} ${a.name}` }))} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="الكمية" type="number" value={quantity} onChange={setQuantity} step="0.000001" required />
                <Field label="السعر للوحدة" type="number" value={price} onChange={setPrice} step="0.000001" required />
              </div>
              <Field label="رسوم / عمولات" type="number" value={fees} onChange={setFees} step="0.01" />
            </>
          ) : (
            <>
              <Select label="نوع الحركة" value={txType} onChange={setTxType} options={[
                { v: 'deposit', l: 'إيداع' }, { v: 'withdrawal', l: 'سحب' }, { v: 'income', l: 'دخل' },
                { v: 'expense', l: 'مصروف' }, { v: 'dividend', l: 'توزيعات' }, { v: 'interest', l: 'عائد' },
              ]} />
              <Field label="المبلغ" type="number" value={amount} onChange={setAmount} step="0.01" required />
            </>
          )}

          <Select label="الحساب النقدي" value={accountId} onChange={setAccountId} options={accounts.map(a => ({ v: a.id, l: a.name }))} />
          <Field label="التاريخ" type="date" value={date} onChange={setDate} required />
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ملاحظات</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div className="p-5 border-t border-slate-100 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm bg-slate-100 text-slate-700">إلغاء</button>
          <button type="submit" disabled={saving}
            className="px-4 py-2 rounded-xl text-sm bg-blue-600 text-white font-medium flex items-center gap-2 disabled:opacity-50">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} حفظ العملية
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, value, onChange, type = 'text', required, step }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; step?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} required={required} step={step}
        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
    </div>
  )
}

function Select({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string }[]
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
        {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  )
}
