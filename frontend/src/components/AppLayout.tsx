import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  Car,
  Users,
  Wallet,
  BarChart3,
  Shield,
  Headphones,
  Search,
  Bell,
  Sun,
  LogOut
} from 'lucide-react'

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/', badge: null },
  { label: 'Product Stock', icon: Car, path: '/stock', badge: { text: '5,000', gold: true } },
  { label: 'Clients', icon: Users, path: '/clients', badge: null },
  { label: 'Wallet', icon: Wallet, path: '/wallet', badge: null },
  { label: 'Analytics', icon: BarChart3, path: '/analytics', badge: null },
  { label: 'KYC', icon: Shield, path: '/kyc', badge: { text: 'Done', green: true } },
  { label: 'Support', icon: Headphones, path: '/support', badge: null },
]

export default function AppLayout() {
  const [currentDate, setCurrentDate] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const date = new Date()
    setCurrentDate(date.toLocaleDateString('en-US', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }))
  }, [])

  return (
    <div className="flex h-screen min-h-[700px] bg-[#141215]">
      {/* ── SIDEBAR ── */}
      <aside className="w-[230px] min-w-[230px] bg-[#1c181b] border-r border-white/[0.06] flex flex-col relative z-10">
        {/* Logo */}
        <div className="px-5 pt-6 pb-5 border-b border-white/[0.06] flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#ffd700] rounded-md flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 18 18" className="w-[18px] h-[18px] fill-[#141215]">
              <path d="M1 13 Q2 10 5 10 L8 7 Q9.5 5.5 12 6 L17 6 L17 10 Q14 10 12 12 Z" />
              <circle cx="5" cy="13.5" r="1.8" />
              <circle cx="13.5" cy="13.5" r="1.8" />
            </svg>
          </div>
          <span className="font-display text-lg font-bold tracking-[0.04em] text-[#e6e6e6]">
            Market<span className="text-[#ffd700]">flow</span>
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4">
          <div className="px-5 pb-2 pt-2">
            <span className="text-[10px] font-semibold tracking-[0.1em] text-[#878385] uppercase">Main</span>
          </div>
          {NAV_ITEMS.slice(0, 3).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-5 py-2.5 text-[13.5px] font-normal transition-all duration-150 border-l-[3px] cursor-pointer ${
                  isActive
                    ? 'text-[#ffd700] border-l-[#ffd700] bg-[rgba(255, 215, 0, 0.08)] font-medium'
                    : 'text-[#a7a5a7] border-l-transparent hover:text-[#e6e6e6] hover:bg-white/[0.03]'
                }`
              }
            >
              <item.icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.8} />
              {item.label}
              {item.badge && (
                <span className={`ml-auto text-[10px] font-semibold px-[7px] py-[1px] rounded-[10px] font-[var(--font-display)] ${
                  item.badge.gold ? 'bg-[#ffd700] text-[#141215]' :
                  item.badge.green ? 'bg-[#00f5be] text-[#141215]' :
                  'bg-[#0066ff] text-white'
                }`}>
                  {item.badge.text}
                </span>
              )}
            </NavLink>
          ))}

          <div className="px-5 pb-2 pt-4">
            <span className="text-[10px] font-semibold tracking-[0.1em] text-[#878385] uppercase">Finance</span>
          </div>
          {NAV_ITEMS.slice(3, 5).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-5 py-2.5 text-[13.5px] font-normal transition-all duration-150 border-l-[3px] cursor-pointer ${
                  isActive
                    ? 'text-[#ffd700] border-l-[#ffd700] bg-[rgba(255, 215, 0, 0.08)] font-medium'
                    : 'text-[#a7a5a7] border-l-transparent hover:text-[#e6e6e6] hover:bg-white/[0.03]'
                }`
              }
            >
              <item.icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.8} />
              {item.label}
            </NavLink>
          ))}

          <div className="px-5 pb-2 pt-4">
            <span className="text-[10px] font-semibold tracking-[0.1em] text-[#878385] uppercase">Account</span>
          </div>
          {NAV_ITEMS.slice(5).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-5 py-2.5 text-[13.5px] font-normal transition-all duration-150 border-l-[3px] cursor-pointer ${
                  isActive
                    ? 'text-[#ffd700] border-l-[#ffd700] bg-[rgba(255, 215, 0, 0.08)] font-medium'
                    : 'text-[#a7a5a7] border-l-transparent hover:text-[#e6e6e6] hover:bg-white/[0.03]'
                }`
              }
            >
              <item.icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.8} />
              {item.label}
              {item.badge && (
                <span className={`ml-auto text-[10px] font-semibold px-[7px] py-[1px] rounded-[10px] font-[var(--font-display)] ${
                  item.badge.gold ? 'bg-[#ffd700] text-[#141215]' :
                  item.badge.green ? 'bg-[#00f5be] text-[#141215]' :
                  'bg-[#0066ff] text-white'
                }`}>
                  {item.badge.text}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="mt-auto p-5 border-t border-white/[0.06]">
          <div className="flex items-center gap-2.5 cursor-pointer">
            <div className="w-[34px] h-[34px] rounded-full bg-gradient-to-br from-[#10346f] to-[#0066ff] flex items-center justify-center font-display text-[13px] font-bold text-white flex-shrink-0">
              AR
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium text-[#e6e6e6] truncate">Alexandre R.</div>
              <div className="text-[11px] text-[#878385]">Premium Member</div>
            </div>
            <span className="font-display text-[10px] font-bold tracking-[0.08em] px-2 py-[2px] rounded bg-[rgba(255, 215, 0, 0.12)] text-[#ffd700] border border-[#c9a227] flex-shrink-0">
              VIP 2
            </span>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="mt-3 flex items-center gap-2 text-[11px] text-[#878385] hover:text-[#ff4c56] transition-colors w-full"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-[58px] min-h-[58px] bg-[#1c181b] border-b border-white/[0.06] flex items-center px-7 gap-4 z-10">
          <span className="font-display text-xl font-semibold tracking-[0.02em] text-[#e6e6e6]">Dashboard</span>
          <span className="text-xs text-[#878385] ml-1.5">{currentDate}</span>
          <div className="ml-auto flex items-center gap-3">
            {/* Search */}
            <div className="flex items-center gap-2 bg-[#2b2529] border border-white/[0.12] rounded-[10px] px-3 h-[34px] w-[220px]">
              <Search className="w-3.5 h-3.5 text-[#878385] flex-shrink-0" strokeWidth={2} />
              <input
                type="text"
                placeholder="Search products, clients..."
                className="bg-transparent border-none outline-none text-[#e6e6e6] text-[13px] flex-1 font-[var(--font-body)] placeholder:text-[#878385]"
              />
            </div>
            {/* Notification */}
            <button className="w-[34px] h-[34px] rounded-[10px] bg-[#2b2529] border border-white/[0.12] flex items-center justify-center cursor-pointer text-[#a7a5a7] hover:bg-[#322c30] hover:text-[#e6e6e6] transition-all duration-150 relative">
              <Bell className="w-4 h-4" strokeWidth={1.8} />
              <span className="absolute top-1.5 right-1.5 w-[7px] h-[7px] rounded-full bg-[#ffd700] border-[1.5px] border-[#2b2529]" />
            </button>
            {/* Theme */}
            <button className="w-[34px] h-[34px] rounded-[10px] bg-[#2b2529] border border-white/[0.12] flex items-center justify-center cursor-pointer text-[#a7a5a7] hover:bg-[#322c30] hover:text-[#e6e6e6] transition-all duration-150">
              <Sun className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
