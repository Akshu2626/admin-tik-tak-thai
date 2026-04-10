'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  FileText,
  Users,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  UserCog,
  TreePalm,
  CalendarHeart,
} from 'lucide-react';
import { useState, useEffect, type ReactNode } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useUIStore } from '@/stores/ui-store';
import Image from 'next/image';

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: <LayoutDashboard size={20} />,
  },
  { label: 'Attendance', href: '/attendance', icon: <Clock size={20} /> },
  {
    label: 'Apply Leave',
    href: '/leaves/apply',
    icon: <CalendarDays size={20} />,
  },
  {
    label: 'My Requests',
    href: '/leaves/my-requests',
    icon: <FileText size={20} />,
  },
  {
    label: 'Leave Balance',
    href: '/leaves/balance',
    icon: <TreePalm size={20} />,
  },
  {
    label: 'Pending Leaves',
    href: '/leaves/pending',
    icon: <ClipboardList size={20} />,
    roles: ['MANAGER', 'SUPER_ADMIN'],
  },
  {
    label: 'Team Attendance',
    href: '/team/attendance',
    icon: <Users size={20} />,
    roles: ['MANAGER', 'SUPER_ADMIN'],
  },
  {
    label: 'Reports',
    href: '/attendance/report',
    icon: <FileText size={20} />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Holidays',
    href: '/holidays',
    icon: <CalendarHeart size={20} />,
    roles: ['EMPLOYEE', 'MANAGER'],
  },
  { label: 'Notifications', href: '/notifications', icon: <Bell size={20} /> },
];

const settingsItems: NavItem[] = [
  { label: 'Profile', href: '/settings/profile', icon: <Settings size={20} /> },
  {
    label: 'Users',
    href: '/settings/users',
    icon: <UserCog size={20} />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Holidays',
    href: '/settings/holidays',
    icon: <CalendarHeart size={20} />,
    roles: ['SUPER_ADMIN'],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUIStore();
  const [collapsed, setCollapsed] = useState(false);
  const role = user?.role ?? 'EMPLOYEE';

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname, setMobileSidebarOpen]);

  const filteredNav = navItems.filter(
    (item) => !item.roles || item.roles.includes(role)
  );
  const filteredSettings = settingsItems.filter(
    (item) => !item.roles || item.roles.includes(role)
  );

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : user?.email
      ? user.email[0].toUpperCase()
      : 'U';

  return (
    <aside
      className={cn(
        'sidebar',
        collapsed && 'sidebar-collapsed',
        mobileSidebarOpen && 'sidebar-mobile-open'
      )}
    >
      {/* Logo */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          {collapsed ? (
            <Image src={'/favicon.ico'} alt="Logo" width={30} height={30} />
          ) : (
            <Image src={'/logo.svg'} alt="DokWallet" width={160} height={53} />
          )}
        </div>

        <div className="flex items-center">
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="sidebar-nav-section">
          {!collapsed && <p className="sidebar-section-label">Main</p>}
          {filteredNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'sidebar-link',
                pathname === item.href && 'sidebar-link-active'
              )}
              title={collapsed ? item.label : undefined}
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </Link>
          ))}
        </div>

        <Separator className="my-2 opacity-50" />

        <div className="sidebar-nav-section">
          {!collapsed && <p className="sidebar-section-label">Settings</p>}
          {filteredSettings.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'sidebar-link',
                pathname === item.href && 'sidebar-link-active'
              )}
              title={collapsed ? item.label : undefined}
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </Link>
          ))}
        </div>
      </nav>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="sidebar-user-info">
              <p className="sidebar-user-name">
                {user?.name || user?.email || 'Unknown User'}
              </p>
              <p className="sidebar-user-role">{role}</p>
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={async () => {
            await logout();
            window.location.href = '/login';
          }}
          className="sidebar-logout"
          title="Sign out"
        >
          <LogOut size={18} />
        </Button>
      </div>
    </aside>
  );
}
