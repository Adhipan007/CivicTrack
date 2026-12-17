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
import { AnimatePresence, motion } from 'motion/react';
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
    <div className="flex h-full flex-col justify-between border-r border-border bg-surface">
      <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
        {/* Brand header */}
        <div className="relative flex h-16 items-center justify-between overflow-hidden border-b border-border px-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-50 via-transparent to-accent-50/60"
          />
          <Link to="/" onClick={() => setMobileOpen(false)} className="relative">
            <BrandMark />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav aria-label="Workspace navigation" className="space-y-1 px-3 py-4">
          {navItems.map((item, i) => {
            const Icon = item.Icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                style={{ animationDelay: `${i * 35}ms` }}
                className={({ isActive }) =>
                  `group relative flex min-h-[44px] animate-fade-in items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 shadow-[inset_0_0_0_1px_rgba(51,102,242,0.15)]'
                      : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-brand-500 to-accent-500"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isActive ? 'scale-110' : 'group-hover:scale-110'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="relative">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Account footer */}
      <div className="border-t border-border bg-gradient-to-b from-surface to-ink-50/50 p-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 text-xs font-bold text-white shadow-glow">
            {user ? getInitials(user.fullName) : 'CT'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink-900">{user?.fullName}</p>
            <p className="truncate text-xs text-ink-500">{roleLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink-600 transition-all duration-200 hover:border-danger-200 hover:bg-danger-50 hover:text-danger-700 active:scale-[0.98]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:shadow-[4px_0_24px_-12px_rgba(16,24,40,0.08)]">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            className="fixed inset-0 z-50 flex lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="fixed inset-0 bg-ink-950/50 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="relative z-10 w-72 max-w-[85vw] shadow-lift"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <SidebarContent />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border bg-surface/80 px-3 backdrop-blur-md sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden truncate text-xs font-medium text-ink-400 sm:block">
                {breadcrumb}
              </p>
              <h1 className="truncate font-display text-base font-semibold tracking-tight text-ink-900 sm:text-lg">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {primaryAction}
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 px-3 py-4 pb-28 sm:p-6 sm:pb-28 lg:p-8 lg:pb-8">
          <div className="mx-auto max-w-6xl space-y-5 animate-fade-up sm:space-y-6">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile thumb-zone bottom navigation bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-[68px] items-stretch border-t border-border bg-surface/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        {bottomTabs.map((tab) => {
          const Icon = tab.Icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `group relative flex flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  isActive ? 'text-brand-700' : 'text-ink-500 hover:text-ink-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="bottom-nav-active"
                      className="absolute inset-x-2 inset-y-1.5 -z-10 rounded-xl bg-brand-50"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 ${
                      isActive ? '-translate-y-0.5 scale-110' : 'group-hover:-translate-y-0.5'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="relative">{tab.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}