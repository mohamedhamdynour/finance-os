import type { Snapshot } from './alerts'

export interface RiskMetrics {
  maxDrawdown: number          // نسبة %
  volatility: number           // انحراف معياري سنوي %
  sharpeRatio: number          // عائد معدل للمخاطر (يفترض rf = 0)
  sortinoRatio: number         // يركز على العوائد السلبية
  valueAtRisk95: number        // أقصى خسارة متوقعة يومياً بثقة 95%
  currentDrawdown: number      // التراجع الحالي من القمة %
  positiveDays: number
  negativeDays: number
  bestDay: number              // % أفضل يوم
  worstDay: number             // % أسوأ يوم
  sampleSize: number
  insufficientData: boolean
}

const dailyReturns = (snapshots: Snapshot[]): number[] => {
  const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date))
  const rets: number[] = []
  for (let i = 1; i < sorted.length; i++) {
    const prev = Number(sorted[i - 1].net_worth)
    const cur = Number(sorted[i].net_worth)
    if (prev > 0) rets.push((cur - prev) / prev)
  }
  return rets
}

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / (xs.length || 1)

const stdDev = (xs: number[], m?: number) => {
  const mu = m ?? mean(xs)
  const variance = xs.reduce((s, x) => s + (x - mu) ** 2, 0) / Math.max(1, xs.length - 1)
  return Math.sqrt(variance)
}

export function computeRiskMetrics(snapshots: Snapshot[]): RiskMetrics {
  const empty: RiskMetrics = {
    maxDrawdown: 0, volatility: 0, sharpeRatio: 0, sortinoRatio: 0,
    valueAtRisk95: 0, currentDrawdown: 0, positiveDays: 0, negativeDays: 0,
    bestDay: 0, worstDay: 0, sampleSize: 0, insufficientData: true,
  }
  if (snapshots.length < 3) return empty

  const rets = dailyReturns(snapshots)
  if (rets.length < 2) return empty

  // Max Drawdown
  let peak = -Infinity
  let maxDD = 0
  let currentPeak = -Infinity
  const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date))
  sorted.forEach(s => {
    const v = Number(s.net_worth)
    if (v > peak) peak = v
    if (peak > 0) {
      const dd = (v - peak) / peak
      if (dd < maxDD) maxDD = dd
    }
    if (v > currentPeak) currentPeak = v
  })
  const currentDD = currentPeak > 0
    ? ((Number(sorted[sorted.length - 1].net_worth) - currentPeak) / currentPeak) * 100
    : 0

  // Volatility (سنوية، بافتراض بيانات يومية)
  const mu = mean(rets)
  const sd = stdDev(rets, mu)
  const annualVol = sd * Math.sqrt(252) * 100

  // Sharpe Ratio (rf = 0)
  const annualReturn = mu * 252
  const sharpe = sd > 0 ? (annualReturn / sd) / Math.sqrt(252) * Math.sqrt(252) : 0
  // Sharpe = (annualReturn - rf) / annualVol; with rf=0
  const sharpeClean = annualVol > 0 ? (annualReturn * 100) / annualVol : 0

  // Sortino Ratio
  const negativeRets = rets.filter(r => r < 0)
  const downsideDev = negativeRets.length > 0
    ? Math.sqrt(negativeRets.reduce((s, r) => s + r ** 2, 0) / negativeRets.length)
    : 0
  const sortino = downsideDev > 0 ? (mu / downsideDev) * Math.sqrt(252) : 0

  // VaR 95% (parametric) — خسارة يومية محتملة
  const var95 = (1.645 * sd) * 100

  const positiveDays = rets.filter(r => r > 0).length
  const negativeDays = rets.filter(r => r < 0).length
  const bestDay = Math.max(...rets) * 100
  const worstDay = Math.min(...rets) * 100

  return {
    maxDrawdown: maxDD * 100,
    volatility: annualVol,
    sharpeRatio: sharpeClean,
    sortinoRatio: sortino,
    valueAtRisk95: var95,
    currentDrawdown: currentDD,
    positiveDays,
    negativeDays,
    bestDay,
    worstDay,
    sampleSize: rets.length,
    insufficientData: rets.length < 10,
  }
}

export const riskLevel = (score: number): { label: string; color: 'emerald' | 'amber' | 'red' } => {
  if (score >= 70) return { label: 'منخفض', color: 'emerald' }
  if (score >= 40) return { label: 'متوسط', color: 'amber' }
  return { label: 'مرتفع', color: 'red' }
}

// مؤشر مركب من 0 (سيئ) إلى 100 (جيد) — تعليمي فقط
export function riskScore(m: RiskMetrics): number {
  if (m.insufficientData) return 50
  let score = 100
  if (m.maxDrawdown < -30) score -= 30
  else if (m.maxDrawdown < -20) score -= 20
  else if (m.maxDrawdown < -10) score -= 10
  if (m.volatility > 40) score -= 25
  else if (m.volatility > 25) score -= 15
  else if (m.volatility > 15) score -= 5
  if (m.sharpeRatio < 0) score -= 20
  else if (m.sharpeRatio < 1) score -= 5
  if (m.valueAtRisk95 > 5) score -= 15
  else if (m.valueAtRisk95 > 3) score -= 7
  return Math.max(0, Math.min(100, score))
}
