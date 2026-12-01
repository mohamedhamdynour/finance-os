import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useState } from 'react'

const NAV_SECTIONS = [
  {
    label: 'نظرة عامة',
    items: [
      { to: '/', label: 'لوحة التحكم', ico: '▦', end: true },
      { to: '/portfolio', label: 'الأصول والاستثمارات', ico: '◈' },
      { to: '/transactions', label: 'سجل العمليات', ico: '⇄' },
    ],
  },
  {
    label: 'إدارة الأموال',
    items: [
      { to: '/accounts', label: 'الحسابات والسيولة', ico: '▤' },
      { to: '/debts', label: 'الديون والالتزامات', ico: '⇅' },
      { to: '/goals', label: 'الأهداف والادخار', ico: '◎' },
    ],
  },
  {
    label: 'التحليل والضبط',
    items: [
      { to: '/analysis', label: 'التحليل والمخاطر', ico: '⌁' },
      { to: '/settings', label: 'الإعدادات والنسخ', ico: '⚙' },
    ],
  },
]

const MOBILE_NAV = [
  { to: '/', label: 'الرئيسية', ico: '▦', end: true },
  { to: '/portfolio', label: 'الأصول', ico: '◈' },
  { to: '/transactions', label: 'العمليات', ico: '⇄' },
  { to: '/goals', label: 'الأهداف', ico: '◎' },
  { to: '/settings', label: 'الإعدادات', ico: '⚙' },
]

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const logout = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app" dir="rtl">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">م</div>
          <div>
            <h1>محفظتي المالية</h1>
            <p>PERSONAL FINANCE OS</p>
          </div>
        </div>

        <div>
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="nav-label">{section.label}</div>
              <nav className="nav">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => (isActive ? 'active' : '')}
                  >
                    <span className="ico">{item.ico}</span>
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="local-badge">
            <span className="dot"></span>
            <span>متصل بـ Supabase</span>
          </div>
          <div className="local-badge" style={{ padding: 0, marginTop: 6 }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              🔒 {user?.email}
            </span>
          </div>
          <button
            onClick={logout}
            className="nav"
            style={{
              marginTop: 8,
              width: '100%',
              background: 'transparent',
              border: 0,
              color: '#8fa0b8',
              padding: '9px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              borderRadius: 10,
              fontFamily: 'inherit',
              fontSize: 12,
            }}
          >
            <span className="ico">↩</span> تسجيل الخروج
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>

      <nav className="mobile-nav">
        {MOBILE_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <span>{item.ico}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
