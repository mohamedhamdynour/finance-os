import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import type { Asset } from '../../lib/finance/types'
import { assetValue, money, percent } from '../../lib/finance/logic'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#64748b']

export function AssetDonut({ assets }: { assets: Asset[] }) {
  const active = assets.filter(a => a.quantity > 0)
  const groups = [
    { name: 'أسهم', value: active.filter(a => a.type === 'stock').reduce((s, a) => s + assetValue(a), 0) },
    { name: 'صناديق', value: active.filter(a => a.type === 'fund').reduce((s, a) => s + assetValue(a), 0) },
    { name: 'ذهب', value: active.filter(a => a.type === 'gold').reduce((s, a) => s + assetValue(a), 0) },
    { name: 'شهادات', value: active.filter(a => a.type === 'certificate').reduce((s, a) => s + assetValue(a), 0) },
    { name: 'أخرى', value: active.filter(a => a.type === 'other').reduce((s, a) => s + assetValue(a), 0) },
  ].filter(g => g.value > 0)

  const total = groups.reduce((s, g) => s + g.value, 0)

  if (groups.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
        لا توجد أصول للعرض
      </div>
    )
  }

  return (
    <div className="flex flex-col md:flex-row items-center gap-6">
      <div className="w-full md:w-1/2 h-56 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={groups} dataKey="value" nameKey="name" cx="50%" cy="50%"
              innerRadius={55} outerRadius={85} paddingAngle={2}>
              {groups.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v: any) => money(Number(v))} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-[10px] text-slate-500">إجمالي الاستثمارات</p>
          <p className="text-base font-bold text-slate-900">{money(total)}</p>
        </div>
      </div>
      <div className="w-full md:w-1/2 space-y-2">
        {groups.map((g, i) => (
          <div key={g.name} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="text-slate-700">{g.name}</span>
            </div>
            <span className="font-medium text-slate-900">{percent(total > 0 ? (g.value / total) * 100 : 0)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
