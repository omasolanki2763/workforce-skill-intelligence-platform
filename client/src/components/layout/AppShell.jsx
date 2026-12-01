import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Bars3Icon,
  BellIcon,
  ChevronRightIcon,
  ArrowLeftOnRectangleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import Sidebar from './Sidebar';
import ErrorBoundary from '../common/ErrorBoundary';

// ─── Route metadata ─────────────────────────────────────────────
const ROUTE_META = {
  '/home':                  { title: 'Dashboard',          crumbs: [] },
  '/analytics':             { title: 'Analytics',          crumbs: ['Analytics'] },
  '/grid':                  { title: 'Application Screening', crumbs: ['Recruitment', 'Screening'] },
  '/jobs':                  { title: 'Jobs, Depts & Roles', crumbs: ['Recruitment', 'Jobs'] },
  '/job-management':        { title: 'Job Management',     crumbs: ['Recruitment', 'Jobs'] },
  '/compliance':            { title: 'Compliance',         crumbs: ['Recruitment', 'Compliance'] },
  '/permissions/roles':     { title: 'Role Permissions',   crumbs: ['Recruitment', 'Permissions'] },
  '/permissions/overrides': { title: 'Employee Overrides', crumbs: ['Recruitment', 'Permissions'] },
  '/fitness-allocation':    { title: 'Fitness Allocation', crumbs: ['Intelligence', 'Fitness'] },
  '/fitness-tfidf':         { title: 'Fitness TF-IDF',     crumbs: ['Intelligence', 'Fitness'] },
  '/interviews/calendar':   { title: 'Interview Calendar', crumbs: ['Intelligence', 'Interviews'] },
  '/interviews/timeline':   { title: 'Interview Timeline', crumbs: ['Intelligence', 'Interviews'] },
  '/skill-gap':             { title: 'Skill Gap Analysis', crumbs: ['Intelligence', 'Skills'] },
  '/job-prediction':        { title: 'Job Prediction',     crumbs: ['Intelligence', 'Prediction'] },
  '/skills':                { title: 'Skills',             crumbs: ['Master Data', 'Skills'] },
  '/skill-frameworks':      { title: 'Skill Frameworks',   crumbs: ['Master Data', 'Skills'] },
  '/master/departments':    { title: 'Department Master',  crumbs: ['Master Data', 'Departments'] },
  '/master/employees':      { title: 'Employee Master',    crumbs: ['Master Data', 'Employees'] },
  '/master/roles':          { title: 'Role Master',        crumbs: ['Master Data', 'Roles'] },
  '/master/goals':          { title: 'Goal Master',        crumbs: ['Master Data', 'Goals'] },
  '/master/authority':      { title: 'Authority',          crumbs: ['Master Data', 'Authority'] },
  '/dept-head-control':     { title: 'Dept Head Control',  crumbs: ['Control'] },
  '/self-assessment':       { title: 'Self Assessment',    crumbs: ['Assessment'] },
};

const getRouteMeta = (pathname) => {
  if (ROUTE_META[pathname]) return ROUTE_META[pathname];
  const prefixes = ['/grid/view', '/grid/edit', '/interviews/', '/merits/'];
  for (const p of prefixes) {
    if (pathname.startsWith(p)) {
      if (p === '/grid/view') return { title: 'View Applicant', crumbs: ['Recruitment', 'Screening'] };
      if (p === '/grid/edit') return { title: 'Edit Applicant', crumbs: ['Recruitment', 'Screening'] };
      if (p === '/interviews/') return { title: 'Interview Details', crumbs: ['Intelligence', 'Interviews'] };
      if (p === '/merits/') return { title: 'Merit Details', crumbs: ['Intelligence', 'Merit'] };
    }
  }
  return { title: 'BISAG-N', crumbs: [] };
};

const getInitials = (user) => {
  if (!user) return 'U';
  const name = user.fullName || user.username || '';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
};

// ─── Top Bar ──────────────────────────────────────────────────────
const TopBar = ({ onMobileMenuOpen, collapsed }) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const meta = getRouteMeta(location.pathname);

  const userData = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  const displayUser = user || userData;

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  return (
    <header
      className="topbar-area fixed z-30 bg-white/95 backdrop-blur-sm flex items-center gap-3 px-4 transition-[left,width] duration-300 ease-in-out"
      style={{
        top: 0,
        left: 0,
        right: 0,
        height: 56,
        borderBottom: '1px solid rgba(0,0,0,0.06)',
      }}
      role="banner"
    >
      {/* Mobile-only hamburger */}
      <button
        onClick={onMobileMenuOpen}
        className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        aria-label="Open navigation menu"
      >
        <Bars3Icon className="w-5 h-5" />
      </button>

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0 flex-1">
        <span className="text-gray-400 font-medium truncate hidden sm:block">Home</span>
        {meta.crumbs.map((crumb, i) => (
          <React.Fragment key={i}>
            <ChevronRightIcon className="w-3 h-3 text-gray-300 flex-shrink-0 hidden sm:block" aria-hidden="true" />
            <span
              className={`truncate hidden sm:block ${
                i === meta.crumbs.length - 1 ? 'text-gray-500 font-medium' : 'text-gray-400'
              }`}
            >
              {crumb}
            </span>
          </React.Fragment>
        ))}
        {meta.crumbs.length > 0 && (
          <ChevronRightIcon className="w-3 h-3 text-gray-300 flex-shrink-0 hidden sm:block" aria-hidden="true" />
        )}
        <span className="font-semibold text-gray-900 truncate">{meta.title}</span>
      </nav>

      {/* Right side */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          className="relative p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
          aria-label="Notifications"
        >
          <BellIcon className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
        </button>

        {/* User avatar + dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-gray-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-500 to-primary-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <span className="text-white text-[11px] font-bold">{getInitials(displayUser)}</span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-semibold text-gray-800 leading-none">
                {displayUser?.fullName || displayUser?.username || 'User'}
              </p>
              <p className="text-[10px] text-gray-400 leading-none mt-0.5 capitalize">
                {typeof displayUser?.role === 'object'
                  ? displayUser?.role?.name
                  : displayUser?.role || 'User'}
              </p>
            </div>
          </button>

          {dropdownOpen && (
            <div
              className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-xl border border-gray-100 shadow-xl py-1.5 animate-scale-in"
              style={{ zIndex: 50 }}
              role="menu"
            >
              <div className="px-3 py-2.5 border-b border-gray-100 mb-1">
                <p className="text-xs font-semibold text-gray-800 truncate">
                  {displayUser?.fullName || displayUser?.username || 'User'}
                </p>
                <p className="text-[10px] text-gray-400 truncate mt-0.5">
                  {displayUser?.email || ''}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors rounded-lg mx-0"
                role="menuitem"
              >
                <ArrowLeftOnRectangleIcon className="w-4 h-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

// ─── AppShell ─────────────────────────────────────────────────────
const AppShell = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  // Close mobile sidebar on Escape key
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [mobileOpen]);

  const toggleDesktopSidebar = useCallback(() => setSidebarCollapsed(prev => !prev), []);

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* ─── Desktop Sidebar ─────────────────────────────────────── */}
      <div className="hidden lg:block">
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleDesktopSidebar} />
      </div>

      {/* ─── Mobile Sidebar Overlay ──────────────────────────────── */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
        {/* Sidebar panel */}
        <div
          className={`absolute top-0 left-0 h-full transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar collapsed={false} onToggle={() => setMobileOpen(false)} />
          {/* Close button overlaid on sidebar */}
          <button
            onClick={() => setMobileOpen(false)}
            className="absolute top-3 right-3 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
            aria-label="Close navigation"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ─── Main area ───────────────────────────────────────────── */}
      <div
        className="flex flex-col flex-1 min-w-0 transition-[margin] duration-300 ease-in-out"
        style={{ marginLeft: 0 }}
      >
        {/* Desktop margin spacer — pushes content right of sidebar */}
        <style>{`
          @media (min-width: 1024px) {
            .main-content-area { margin-left: ${sidebarCollapsed ? 72 : 256}px !important; }
            .topbar-area { left: ${sidebarCollapsed ? 72 : 256}px !important; }
          }
        `}</style>

        <TopBar
          onMobileMenuOpen={() => setMobileOpen(true)}
          collapsed={sidebarCollapsed}
        />

        <main
          className="main-content-area flex-1 overflow-x-hidden p-4 md:p-6 transition-[margin] duration-300 ease-in-out"
          style={{ marginTop: 56 }}
        >
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

export default AppShell;
