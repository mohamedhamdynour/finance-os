export interface Account {
  id: string
  name: string
  type: string
  balance: number
  currency: string
  min_balance: number
  notes?: string
}

export interface Asset {
  id: string
  name: string
  symbol?: string
  type: 'stock' | 'fund' | 'gold' | 'certificate' | 'other'
  sector?: string
  quantity: number
  avg_cost: number
  current_price: number
  price_date?: string
  unit: string
  purity?: string
  notes?: string
}

export interface Transaction {
  id: string
  type: string
  asset_id?: string
  account_id?: string
  quantity?: number
  price?: number
  fees: number
  amount: number
  cash_effect: number
  realized_pnl: number
  date: string
  notes?: string
}

export interface Debt {
  id: string
  name: string
  kind: 'owed' | 'receivable'
  original: number
  remaining: number
  due_date?: string
  monthly_payment: number
  notes?: string
}

export interface Goal {
  id: string
  name: string
  kind: string
  target: number
  current: number
  target_date?: string
  monthly_contribution: number
  notes?: string
}

export interface Settings {
  maxAssetPct: number
  maxSectorPct: number
  maxGoldPct: number
  minCashPct: number
  lossWarnPct: number
  stalePriceDays: number
  minCashReserve: number
  monthlyInvestPlan: number
  monthlyEmergencyPlan: number
  emergencyTarget: number
}
