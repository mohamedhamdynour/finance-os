import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {
  LayoutDashboard, Briefcase, ArrowLeftRight, Coins, Landmark,
  CreditCard, Target, Settings, LogOut, Menu, X
} from 'lucide-react'
import { useState } from 'react'
import { BarChart3 } from 'lucide-react'

const nav = [
  { to: '/', label: 'لوحة التحكم', icon: LayoutDashboard, end: true },
  { to: '/portfolio', label: 'الأصول والاستثمارات', icon: Briefcase },
  { to: '/transactions', label: 'سجل العمليات', icon: ArrowLeftRight },
  { to: '/accounts', label: 'الحسابات والسيولة', icon: Landmark },
  { to: '/debts', label: 'الديون والالتزامات', icon: CreditCard },
  { to: '/goals', label: 'الأهداف والادخار', icon: Target },
  { to: '/analysis', label: 'التحليل والمخاطر', icon: BarChart3 },
  { to: '/settings', label: 'الإعدادات', icon: Settings },
]

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const logout = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  const Sidebar = () => (
    <aside className="h-full bg-slate-900 text-white flex flex-col p-4 w-64">
      <div className="flex items-center gap-3 px-2 pb-5 border-b border-slate-800">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center font-black">م</div>
        <div>
          <h1 className="text-sm font-bold">محفظتي المالية</h1>
          <p className="text-[10px] text-slate-400 tracking-wider">PERSONAL FINANCE OS</p>
        </div>
      </div>
      <nav className="flex-1 mt-4 space-y-1 overflow-y-auto">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'text-slate-300 hover:bg-slate-800'
              }`}>
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-800 pt-3 mt-2">
        <p className="text-[10px] text-slate-500 px-2 mb-2 truncate">{user?.email}</p>
        <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-red-600/20 hover:text-red-300 transition">
          <LogOut className="w-4 h-4" /> تسجيل الخروج
        </button>
      </div>
    </aside>
  )

  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      <div className="hidden lg:block sticky top-0 h-screen"><Sidebar /></div>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 h-full"><Sidebar /></div>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <button onClick={() => setOpen(true)} className="p-2 -mr-2"><Menu className="w-6 h-6" /></button>
          <h1 className="font-bold">محفظتي المالية</h1>
          <div className="w-6" />
        </header>
        <main className="p-4 md:p-8 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
