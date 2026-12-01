import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart } from 'recharts'
import type { Snapshot } from '../../lib/finance/alerts'
import { money } from '../../lib/finance/logic'

export function NetWorthChart({ snapshots }: { snapshots: Snapshot[] }) {
  const data = [...snapshots]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(s => ({
      date: new Date(s.date + 'T12:00:00').toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' }),
      netWorth: Number(s.net_worth),
      investments: Number(s.investments),
      cash: Number(s.cash),
    }))

  if (data.length < 2) {
    return (
      <div className="h-64 flex items-center justify-center text-center text-slate-400 text-sm px-6">
        <div>
          <p>تحتاج على الأقل لقطتين لعرض التطور</p>
          <p className="text-xs mt-1">سجّل لقطة يوميًا من صفحة التحليل</p>
        </div>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="nw" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }}
          tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
        <Tooltip
          formatter={(v: any) => money(Number(v))}
          contentStyle={{ fontFamily: 'Cairo', fontSize: 12, borderRadius: 10, border: '1px solid #e2e8f0' }}
        />
        <Area type="monotone" dataKey="netWorth" name="صافي الثروة"
          stroke="#3b82f6" strokeWidth={2} fill="url(#nw)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}
