import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  ClipboardList,
  FilePlus2,
  FolderKanban,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandMark } from './BrandMark';
import { NotificationBell } from './NotificationBell';
import { getInitials } from '../utils/format';

interface NavItem {
  to: string;
  label: string;
  Icon: React.ElementType;
}

const RESIDENT_NAV: NavItem[] = [
  { to: '/resident/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/resident/report-new', label: 'Report Issue', Icon: FilePlus2 },
  { to: '/resident/reports', label: 'My Reports', Icon: ClipboardList },
  { to: '/resident/track', label: 'Track Issue', Icon: Search },
  { to: '/notifications', label: 'Notifications', Icon: Bell },
  { to: '/profile', label: 'Profile', Icon: User },
];

const STAFF_NAV: NavItem[] = [
  { to: '/staff/dashboard', label: 'Staff Dashboard', Icon: LayoutDashboard },
  { to: '/staff/reports', label: 'All Reports', Icon: ClipboardList },
  { to: '/staff/assigned', label: 'Assigned to Me', Icon: UserCog },
  { to: '/staff/activity', label: 'Activity History', Icon: History },
  { to: '/notifications', label: 'Notifications', Icon: Bell },
  { to: '/profile', label: 'Profile', Icon: User },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin/dashboard', label: 'Admin Dashboard', Icon: LayoutDashboard },
  { to: '/admin/reports', label: 'Report Management', Icon: ClipboardList },
  { to: '/admin/users', label: 'User Management', Icon: Users },
  { to: '/admin/staff', label: 'Staff Accounts', Icon: ShieldCheck },
  { to: '/admin/categories', label: 'Categories', Icon: FolderKanban },
  { to: '/admin/audit-logs', label: 'Audit Logs', Icon: Activity },
  { to: '/admin/settings', label: 'App Settings', Icon: Settings },
  { to: '/profile', label: 'Profile', Icon: User },
];

const MOBILE_BOTTOM_NAV: Record<'RESIDENT' | 'STAFF' | 'ADMIN', Array<{ to: string; label: string; Icon: React.ElementType }>> = {
  RESIDENT: [
    { to: '/resident/dashboard', label: 'Home', Icon: LayoutDashboard },
    { to: '/resident/report-new', label: 'Report', Icon: FilePlus2 },
    { to: '/resident/reports', label: 'My Issues', Icon: ClipboardList },
    { to: '/resident/track', label: 'Track', Icon: Search },
  ],
  STAFF: [
    { to: '/staff/dashboard', label: 'Overview', Icon: LayoutDashboard },
    { to: '/staff/reports', label: 'Reports', Icon: ClipboardList },
    { to: '/staff/assigned', label: 'Assigned', Icon: UserCog },
    { to: '/staff/activity', label: 'Activity', Icon: History },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Overview', Icon: LayoutDashboard },
    { to: '/admin/reports', label: 'Reports', Icon: ClipboardList },
    { to: '/admin/users', label: 'Users', Icon: Users },
    { to: '/admin/categories', label: 'Categories', Icon: FolderKanban },
  ],
};

export function DashboardLayout({
  title,
  breadcrumb,
  primaryAction,
  children,
}: {
  title: string;
  breadcrumb: string;
  primaryAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems =
    user?.role === 'ADMIN'
      ? ADMIN_NAV
      : user?.role === 'STAFF'
      ? STAFF_NAV
      : RESIDENT_NAV;

  const bottomTabs =
    user?.role === 'ADMIN'
      ? MOBILE_BOTTOM_NAV.ADMIN
      : user?.role === 'STAFF'
      ? MOBILE_BOTTOM_NAV.STAFF
      : MOBILE_BOTTOM_NAV.RESIDENT;

  const roleLabel =
    user?.role === 'ADMIN'
      ? 'Administrator'
      : user?.role === 'STAFF'
      ? 'Municipal Staff'
      : 'Resident';

  const handleLogout = async () => {
    navigate('/login', { replace: true, state: null });
    await logout();
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <Link to="/" onClick={() => setMobileOpen(false)}>
            <BrandMark />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.Icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-900 text-xs font-semibold text-white">
            {user ? getInitials(user.fullName) : 'CT'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.fullName}</p>
            <p className="truncate text-xs text-slate-500">{roleLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 bg-white px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden sm:block truncate text-xs text-slate-500">{breadcrumb}</p>
              <h1 className="truncate font-display text-base sm:text-lg font-semibold text-slate-900">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {primaryAction}
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 px-3 py-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">{children}</div>
        </main>
      </div>

      {/* Mobile thumb-zone bottom navigation bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-stretch border-t border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden"
      >
        {bottomTabs.map((tab) => {
          const Icon = tab.Icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-blue-700 bg-blue-50/50'
                    : 'text-slate-600 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
