'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { LayoutDashboard, FileText, Eye, BarChart3, Trash2, LogOut } from 'lucide-react';
import { getCurrentUser, logout, AuthUser } from '@/lib/auth';
import { GlobalSearch } from '@/components/GlobalSearch';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/reports', label: 'Reports', icon: FileText },
  { href: '/published', label: 'Published', icon: Eye },
  { href: '/insights', label: 'Insights', icon: BarChart3 },
  { href: '/trash', label: 'Removed', icon: Trash2 },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const initials = user
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase()
    : '?';

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-6">
        <Image
          src="/campus-fix-mark.png"
          width={36}
          height={36}
          alt="CampusFix"
          className="h-9 w-9 object-contain shrink-0"
          priority
        />
        <div>
          <p className="text-sm font-semibold text-slate-900">CampusFix</p>
          <p className="text-xs text-slate-500">Admin Dashboard</p>
        </div>
      </div>

      <div className="px-4 pt-4">
        <GlobalSearch />
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">
              {user?.username || user?.name || 'Admin'}
            </p>
            <p className="truncate text-xs text-slate-500">Administrator</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="text-slate-400 hover:text-slate-700"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}