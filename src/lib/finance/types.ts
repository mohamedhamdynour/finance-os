export interface Settings {
  maxAssetPct: number
  maxSectorPct: number
  maxGoldPct: number
  minCashPct: number
  lossWarnPct: number
  stalePriceDays: number
  minCashReserve: number
  drawdownWarnPct: number
  drawdownCriticalPct: number
  monthlyInvestPlan: number
  monthlyEmergencyPlan: number
  emergencyTarget: number
}

export const DEFAULT_SETTINGS: Settings = {
  maxAssetPct: 35, maxSectorPct: 50, maxGoldPct: 25, minCashPct: 10,
  lossWarnPct: 12, stalePriceDays: 7, minCashReserve: 5000,
  drawdownWarnPct: 15, drawdownCriticalPct: 20,
  monthlyInvestPlan: 2500, monthlyEmergencyPlan: 650, emergencyTarget: 30000,
}
