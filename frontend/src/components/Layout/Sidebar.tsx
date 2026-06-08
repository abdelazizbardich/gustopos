import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, ShoppingBag, Tag, ClipboardList,
  CalendarDays, BarChart2, Settings, LogOut, Plus
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Overview' },
  { to: '/menu-items', icon: ShoppingBag, label: 'Menu Items' },
  { to: '/categories', icon: Tag, label: 'Categories' },
  { to: '/orders', icon: ClipboardList, label: 'Orders' },
  { to: '/reservations', icon: CalendarDays, label: 'Bookings' },
  { to: '/analytics', icon: BarChart2, label: 'Analytics' },
]

export default function Sidebar() {
  const { user, logout } = useAuthStore()

  return (
    <aside className="flex flex-col w-60 min-h-screen bg-sidebar-bg text-sidebar-text">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <p className="text-xs font-semibold uppercase tracking-widest text-sidebar-text/60">Admin Panel</p>
        <h1 className="text-lg font-bold text-white mt-0.5">Kitchen Central</h1>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-0.5 px-3">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-500 text-white'
                  : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* New Product CTA */}
      <div className="px-3 pb-3">
        <NavLink
          to="/menu-items/new"
          className="flex items-center gap-2 justify-center w-full py-2.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          New Product
        </NavLink>
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 px-3 py-3 space-y-0.5">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-text hover:bg-sidebar-hover hover:text-white transition-colors"
        >
          <Settings size={18} />
          Settings
        </NavLink>
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-sidebar-text hover:bg-sidebar-hover hover:text-white transition-colors"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  )
}
