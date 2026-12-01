import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, CreditCard, Settings } from 'lucide-react';

export default function AdminSidebar() {
  const location = useLocation();
  
  const links = [
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/payments', label: 'Payments', icon: CreditCard },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="w-48 bg-[#262124] p-4 space-y-1 border-r border-white/[0.06] h-screen">
      <div className="mb-4 px-2">
        <span className="text-xs font-bold text-[var(--accent-primary)] uppercase tracking-wider">Menu</span>
      </div>
      {links.map(link => {
        const isActive = location.pathname === link.to;
        return (
          <Link
            key={link.to}
            to={link.to}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
              isActive 
                ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]' 
                : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-white'
            }`}
          >
            <link.icon size={16} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}