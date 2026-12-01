import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useUserContext } from '../../context/UserContext';
import {
  HomeIcon,
  ChartBarIcon,
  UsersIcon,
  BriefcaseIcon,
  ClipboardDocumentListIcon,
  ShieldCheckIcon,
  KeyIcon,
  UserGroupIcon,
  CpuChipIcon,
  DocumentTextIcon,
  CalendarDaysIcon,
  QueueListIcon,
  ChartPieIcon,
  SparklesIcon,
  BookOpenIcon,
  RectangleStackIcon,
  BuildingOffice2Icon,
  UserCircleIcon,
  TagIcon,
  TrophyIcon,
  LockClosedIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowLeftOnRectangleIcon,
} from '@heroicons/react/24/outline';

const Sidebar = ({ collapsed, onToggle }) => {
  const [userData, setUserData] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, isAdmin, isDeptHead } = useAuth();
  const { isInterviewMode, isMeritMode } = useUserContext();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUserData(JSON.parse(storedUser));
      } catch {}
    }
  }, []);

  const isActive = (path) => location.pathname === path;

  const handleLogoClick = () => navigate('/home');

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  const getInitials = (user) => {
    const name = user?.fullName || user?.username || '';
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // ─── Navigation groups for Admin ─────────────────────────────────
  const adminNavGroups = [
    {
      label: 'Overview',
      items: [
        { name: 'Dashboard', path: '/home', icon: HomeIcon },
        { name: 'Analytics', path: '/analytics', icon: ChartBarIcon },
      ],
    },
    {
      label: 'Recruitment',
      items: [
        {
          name: isMeritMode
            ? 'Merit List Generation'
            : isInterviewMode
            ? 'Interview Scheduling'
            : 'Application Screening',
          path: '/grid',
          icon: UsersIcon,
        },
        { name: 'Jobs, Depts & Roles', path: '/jobs', icon: BriefcaseIcon },
        { name: 'Job Management', path: '/job-management', icon: ClipboardDocumentListIcon },
        { name: 'Compliance', path: '/compliance', icon: ShieldCheckIcon },
        { name: 'Role Permissions', path: '/permissions/roles', icon: KeyIcon },
        { name: 'Employee Overrides', path: '/permissions/overrides', icon: UserGroupIcon },
      ],
    },
    {
      label: 'Intelligence',
      items: [
        { name: 'Fitness Allocation', path: '/fitness-allocation', icon: CpuChipIcon },
        { name: 'Fitness TF-IDF', path: '/fitness-tfidf', icon: DocumentTextIcon },
        { name: 'Interview Calendar', path: '/interviews/calendar', icon: CalendarDaysIcon },
        { name: 'Interview Timeline', path: '/interviews/timeline', icon: QueueListIcon },
        { name: 'Skill Gap', path: '/skill-gap', icon: ChartPieIcon },
        { name: 'Job Prediction', path: '/job-prediction', icon: SparklesIcon },
      ],
    },
    {
      label: 'Master Data',
      items: [
        { name: 'Skills', path: '/skills', icon: BookOpenIcon },
        { name: 'Skill Frameworks', path: '/skill-frameworks', icon: RectangleStackIcon },
        { name: 'Departments', path: '/master/departments', icon: BuildingOffice2Icon },
        { name: 'Employees', path: '/master/employees', icon: UserCircleIcon },
        { name: 'Roles', path: '/master/roles', icon: TagIcon },
        { name: 'Goals', path: '/master/goals', icon: TrophyIcon },
        { name: 'Authority', path: '/master/authority', icon: LockClosedIcon },
      ],
    },
  ];

  const deptHeadMenuItems = [
    { name: 'Dept Head Control', path: '/dept-head-control', icon: UsersIcon },
  ];

  const userMenuItems = [
    { name: 'Profile Details', path: '/home', icon: UserCircleIcon },
    { name: 'Self Assessment', path: '/self-assessment', icon: SparklesIcon },
  ];

  return (
    <aside
      className="fixed top-0 left-0 h-screen z-40 flex flex-col transition-[width] duration-300 ease-in-out overflow-hidden"
      style={{
        width: collapsed ? 72 : 256,
        background: 'linear-gradient(180deg, #0D1B2A 0%, #1B263B 100%)',
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
      role="navigation"
      aria-label="Main navigation"
    >
      {/* ─── Logo / Brand ─────────────────────────────────────── */}
      <div
        className="flex items-center h-14 px-4 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <button
          onClick={handleLogoClick}
          className="flex items-center gap-3 flex-1 min-w-0 focus:outline-none group"
          aria-label="Go to homepage"
        >
          <div className="w-8 h-8 rounded-lg flex-shrink-0 overflow-hidden bg-gradient-to-br from-accent-500 to-primary-600 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200">
            <img
              src="/lavya.jpg"
              alt="BISAG-N"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.parentElement.innerHTML = '<span style="color:white;font-weight:700;font-size:14px">B</span>';
              }}
            />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex flex-col">
              <span className="text-white font-semibold text-sm leading-none tracking-tight truncate" style={{ fontFamily: 'Bricolage Grotesque, DM Sans, sans-serif' }}>
                BISAG-N
              </span>
              <span className="text-slate-500 text-[10px] leading-none mt-0.5 truncate">
                Lavya Workshop
              </span>
            </div>
          )}
        </button>

        {/* Collapse toggle */}
        <button
          onClick={onToggle}
          className="flex-shrink-0 w-6 h-6 rounded-md flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/10 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRightIcon className="w-3.5 h-3.5" />
          ) : (
            <ChevronLeftIcon className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* ─── Navigation ───────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto sidebar-scroll py-3 px-2">
        {isAdmin ? (
          adminNavGroups.map((group, gi) => (
            <div key={group.label} className={gi > 0 ? 'mt-1' : ''}>
              {/* Group label */}
              {!collapsed ? (
                <div className="px-2 pt-4 pb-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                    {group.label}
                  </p>
                </div>
              ) : (
                gi > 0 && (
                  <div className="my-2 mx-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }} />
                )
              )}

              {/* Items */}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.path);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      title={collapsed ? item.name : undefined}
                      className={`flex items-center rounded-xl transition-all duration-150 group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent ${
                        collapsed ? 'justify-center px-0 py-2.5 mx-0' : 'gap-3 px-3 py-2'
                      } ${
                        active
                          ? 'bg-accent-500/20 text-accent-300'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                      }`}
                      style={active ? { boxShadow: 'inset 0 0 0 1px rgba(65,90,119,0.4)' } : {}}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon
                        className={`flex-shrink-0 transition-transform duration-150 ${
                          collapsed ? 'w-5 h-5' : 'w-4 h-4'
                        } ${active ? 'text-accent-400' : 'group-hover:scale-110 text-slate-400'}`}
                      />
                      {!collapsed && (
                        <span className="text-[13px] font-medium leading-none truncate">
                          {item.name}
                        </span>
                      )}
                      {active && !collapsed && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-accent-400 flex-shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        ) : isDeptHead ? (
          <div className="space-y-0.5 mt-1">
            {deptHeadMenuItems.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  title={collapsed ? item.name : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center rounded-xl transition-all duration-150 group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                    collapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2'
                  } ${
                    active
                      ? 'bg-accent-500/20 text-accent-300'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`flex-shrink-0 ${collapsed ? 'w-5 h-5' : 'w-4 h-4'}`} />
                  {!collapsed && <span className="text-[13px] font-medium truncate">{item.name}</span>}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="space-y-0.5 mt-1">
            {userMenuItems.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  title={collapsed ? item.name : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center rounded-xl transition-all duration-150 group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                    collapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2'
                  } ${
                    active
                      ? 'bg-accent-500/20 text-accent-300'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`flex-shrink-0 ${collapsed ? 'w-5 h-5' : 'w-4 h-4'}`} />
                  {!collapsed && <span className="text-[13px] font-medium truncate">{item.name}</span>}
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {/* ─── Bottom: User + Logout ────────────────────────────── */}
      <div
        className="flex-shrink-0 p-3 space-y-2"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        {/* Logout */}
        <button
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`w-full flex items-center rounded-xl transition-all duration-150 text-slate-400 hover:bg-red-500/10 hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 ${
            collapsed ? 'justify-center py-2.5 px-0' : 'gap-3 px-3 py-2'
          }`}
          aria-label="Logout"
        >
          <ArrowLeftOnRectangleIcon className={`flex-shrink-0 ${collapsed ? 'w-5 h-5' : 'w-4 h-4'}`} />
          {!collapsed && <span className="text-[13px] font-medium">Logout</span>}
        </button>

        {/* User info */}
        {userData && (
          <div
            className={`flex items-center rounded-xl px-3 py-2.5 ${collapsed ? 'justify-center px-0' : 'gap-3'}`}
            style={{ background: 'rgba(255,255,255,0.04)' }}
          >
            {/* Avatar */}
            <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-accent-500 to-primary-600 flex items-center justify-center">
              <span className="text-white text-[10px] font-bold">{getInitials(userData)}</span>
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-slate-300 text-xs font-semibold truncate leading-none">
                  {userData.fullName || userData.username || 'User'}
                </p>
                <p className="text-slate-600 text-[10px] truncate leading-none mt-0.5 capitalize">
                  {typeof userData.role === 'object' ? userData.role?.name : userData.role || 'User'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
