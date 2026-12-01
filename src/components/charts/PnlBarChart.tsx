import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, ReferenceLine } from 'recharts'
import type { Asset } from '../../lib/finance/types'
import { assetPnl, assetValue, money } from '../../lib/finance/logic'

export function PnlBarChart({ assets }: { assets: Asset[] }) {
  const data = assets
    .filter(a => a.quantity > 0)
    .map(a => ({ name: a.symbol || a.name.slice(0, 8), pnl: assetPnl(a), value: assetValue(a) }))
    .sort((a, b) => b.pnl - a.pnl)

  if (data.length === 0) {
    return <div className="h-64 flex items-center justify-center text-slate-400 text-sm">لا توجد أصول</div>
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }}
          tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
        <Tooltip formatter={(v: any) => money(Number(v))}
          contentStyle={{ fontFamily: 'Cairo', fontSize: 12, borderRadius: 10 }} />
        <ReferenceLine y={0} stroke="#94a3b8" />
        <Bar dataKey="pnl" name="الربح/الخسارة" radius={[6, 6, 0, 0]}>
          {data.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? '#10b981' : '#ef4444'} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
