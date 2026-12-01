import { useAuth } from '../hooks/useAuth'
import { Shield, Download, LogOut } from 'lucide-react'

export default function Settings() {
  const { user, signOut } = useAuth()
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">الإعدادات</h1>
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center"><Shield className="w-5 h-5" /></div>
          <div>
            <p className="font-medium">الحساب</p>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>
        <button onClick={() => signOut()}
          className="w-full py-2.5 rounded-xl bg-red-50 text-red-600 font-medium text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition">
          <LogOut className="w-4 h-4" /> تسجيل الخروج
        </button>
      </div>
    </div>
  )
}
