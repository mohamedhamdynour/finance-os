import { AlertTriangle, AlertCircle, Info, CheckCircle2 } from 'lucide-react'
import type { Alert } from '../lib/finance/alerts'
import { alertStyle } from '../lib/finance/alerts'

const ICONS = {
  critical: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  ok: CheckCircle2,
}

export function AlertCard({ alert }: { alert: Alert }) {
  const style = alertStyle[alert.level]
  const Icon = ICONS[alert.level]
  return (
    <div className={`${style.bg} ${style.border} border rounded-xl p-4 flex gap-3`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${style.icon}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-bold ${style.text}`}>{alert.title}</p>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{alert.detail}</p>
        <p className="text-[10px] text-slate-400 mt-1.5">{alert.source}</p>
      </div>
    </div>
  )
}
