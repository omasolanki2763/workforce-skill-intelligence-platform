import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProfileDetails from './ProfileDetails';
import { advertisementAPI } from '../utils/api';
import { format } from 'date-fns';
import {
  UsersIcon,
  CpuChipIcon,
  ChartPieIcon,
  SparklesIcon,
  ChartBarIcon,
  BuildingOffice2Icon,
  BriefcaseIcon,
  MegaphoneIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import {
  FaBullhorn,
  FaCalendarAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaFilePdf,
  FaEye
} from 'react-icons/fa';
import AdDetailsModal from '../components/common/AdDetailsModal';
import PreviewModal from '../components/common/PreviewModal';

const Home = () => {
  const { isAdmin } = useAuth();
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAdDetail, setSelectedAdDetail] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    if (isAdmin) {
      fetchAds();
    }
  }, [isAdmin]);

  const fetchAds = async () => {
    setLoading(true);
    try {
      const res = await advertisementAPI.getAll();
      setAds(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch ads for dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  // Derived stats from ads
  const stats = useMemo(() => ({
    total: ads.length,
    active: ads.filter(a => a.isActive).length,
    departments: new Set(
      ads.map(a => a.department?._id || a.department).filter(Boolean)
    ).size,
    jobs: new Set(
      ads.map(a => {
        if (typeof a.job === 'object') return a.job?._id;
        return a.job;
      }).filter(Boolean)
    ).size,
  }), [ads]);

  // Quick action shortcuts
  const quickActions = [
    {
      label: 'Application Screening',
      path: '/grid',
      Icon: UsersIcon,
      bg: 'bg-primary-50 border-primary-100 text-primary-700 hover:bg-primary-100',
    },
    {
      label: 'Fitness Allocation',
      path: '/fitness-allocation',
      Icon: CpuChipIcon,
      bg: 'bg-accent-50 border-accent-100 text-accent-700 hover:bg-accent-100',
    },
    {
      label: 'Skill Gap Analysis',
      path: '/skill-gap',
      Icon: ChartPieIcon,
      bg: 'bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100',
    },
    {
      label: 'Job Prediction',
      path: '/job-prediction',
      Icon: SparklesIcon,
      bg: 'bg-amber-50 border-amber-100 text-amber-700 hover:bg-amber-100',
    },
    {
      label: 'Analytics',
      path: '/analytics',
      Icon: ChartBarIcon,
      bg: 'bg-secondary-50 border-secondary-100 text-secondary-700 hover:bg-secondary-100',
    },
    {
      label: 'Master Data',
      path: '/master/departments',
      Icon: BuildingOffice2Icon,
      bg: 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100',
    },
  ];

  const statCards = [
    {
      label: 'Total Advertisements',
      value: stats.total,
      Icon: MegaphoneIcon,
      iconBg: 'bg-primary-50 text-primary-600',
      ringColor: 'ring-primary-100',
      change: `${stats.active} active`,
    },
    {
      label: 'Active Positions',
      value: stats.active,
      Icon: CheckCircleIcon,
      iconBg: 'bg-emerald-50 text-emerald-600',
      ringColor: 'ring-emerald-100',
      change: stats.total > 0 ? `${Math.round((stats.active / stats.total) * 100)}% fill rate` : '0% fill rate',
    },
    {
      label: 'Departments Hiring',
      value: stats.departments,
      Icon: BuildingOffice2Icon,
      iconBg: 'bg-accent-50 text-accent-600',
      ringColor: 'ring-accent-100',
      change: 'unique departments',
    },
    {
      label: 'Open Roles',
      value: stats.jobs,
      Icon: BriefcaseIcon,
      iconBg: 'bg-amber-50 text-amber-600',
      ringColor: 'ring-amber-100',
      change: 'distinct job codes',
    },
  ];

  // Show ProfileDetails for regular users
  if (!isAdmin) {
    return <ProfileDetails />;
  }

  return (
    <div className="max-w-7xl mx-auto pb-10 animate-fade-in">
      {/* ─── Page Header ───────────────────────────────────────────── */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-gray-900 leading-tight" style={{ fontFamily: 'Bricolage Grotesque, DM Sans, sans-serif' }}>
          Dashboard
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Welcome back. Here's what's happening across your platform.</p>
      </div>

      {/* ─── Stats Row ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
        {statCards.map((s, i) => {
          const Icon = s.Icon;
          return (
            <div
              key={s.label}
              className="stat-card group"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ring-1 ${s.iconBg} ${s.ringColor} transition-transform duration-200 group-hover:scale-110`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mb-1">
                <p className="text-2xl font-bold text-gray-900 tabular-nums" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
                  {loading ? (
                    <span className="inline-block w-10 h-7 bg-gray-100 rounded-lg animate-pulse" />
                  ) : (
                    s.value
                  )}
                </p>
              </div>
              <p className="text-xs font-medium text-gray-500 leading-tight">{s.label}</p>
              <p className="text-[11px] text-gray-400 mt-1">{s.change}</p>
            </div>
          );
        })}
      </div>

      {/* ─── Content Grid ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <div className="card h-full">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {quickActions.map((action) => {
                const Icon = action.Icon;
                return (
                  <Link
                    key={action.path}
                    to={action.path}
                    className={`action-card border ${action.bg} transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500`}
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/80 shadow-sm ring-1 ring-black/5">
                      <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                    </div>
                    <span className="text-[11px] font-semibold leading-tight">{action.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* System overview */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-gray-50 to-gray-50/50">
                <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0 ring-1 ring-black/5">
                  <img
                    src="/lavya.jpg"
                    alt="BISAG-N"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.style.background = 'linear-gradient(135deg, #415A77, #1B263B)';
                      e.target.parentElement.innerHTML += '<span style="color:white;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;width:100%;height:100%">B</span>';
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-800">BISAG-N Platform</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Workforce Skill Intelligence</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Advertisements Overview */}
        <div className="lg:col-span-2">
          <div className="card flex flex-col h-full p-0 overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-primary-50 flex items-center justify-center">
                  <FaBullhorn className="text-primary-600 text-xs" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900">Available Advertisements</h3>
                {!loading && ads.length > 0 && (
                  <span className="badge bg-gray-100 text-gray-600 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                    {ads.length}
                  </span>
                )}
              </div>
              <Link
                to="/grid"
                className="text-xs font-semibold text-accent-600 hover:text-accent-700 flex items-center gap-1 transition-colors"
              >
                Manage All
                <ArrowRightIcon className="w-3 h-3" />
              </Link>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar" style={{ maxHeight: 440 }}>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <div className="w-8 h-8 rounded-full border-2 border-primary-200 border-t-primary-600 animate-spin" />
                  <p className="text-gray-400 text-sm mt-3 font-medium">Loading...</p>
                </div>
              ) : ads.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mb-3">
                    <FaBullhorn className="text-gray-300 text-xl" />
                  </div>
                  <p className="text-gray-400 text-sm font-medium">No advertisements yet</p>
                  <Link to="/grid" className="mt-3 text-xs text-accent-600 font-semibold hover:underline">
                    Create your first ad →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {ads.map((ad) => (
                    <button
                      key={ad._id}
                      onClick={() => setSelectedAdDetail(ad)}
                      className="w-full text-left px-5 py-4 hover:bg-gray-50/80 transition-colors group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5">
                            <h4 className="font-semibold text-gray-900 text-sm truncate group-hover:text-accent-700 transition-colors">
                              {ad.title}
                            </h4>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-2">
                            {ad.department && (
                              <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md font-semibold">
                                {ad.department.name}
                              </span>
                            )}
                            {ad.job && (
                              <span className="text-[10px] bg-accent-50 text-accent-700 px-2 py-0.5 rounded-md font-bold tracking-wide border border-accent-100">
                                {typeof ad.job === 'object' ? ad.job.jobCode : 'JOB'}
                              </span>
                            )}
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-md font-semibold flex items-center gap-1 ${
                                ad.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {ad.isActive ? (
                                <><FaCheckCircle className="text-emerald-500" />Active</>
                              ) : (
                                <><FaTimesCircle className="text-gray-400" />Draft</>
                              )}
                            </span>
                          </div>
                          {ad.lastDateToApply && (
                            <div className="flex items-center gap-1 text-[11px] text-gray-400">
                              <CalendarDaysIcon className="w-3 h-3" />
                              <span>
                                Deadline:{' '}
                                <span className="font-semibold text-gray-600">
                                  {format(new Date(ad.lastDateToApply), 'dd MMM yyyy')}
                                </span>
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gray-100 group-hover:bg-accent-600 flex items-center justify-center transition-colors">
                          <FaEye className="text-gray-400 group-hover:text-white text-xs transition-colors" />
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/50">
              <Link
                to="/grid"
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-white border border-gray-200 text-accent-600 text-sm font-semibold rounded-xl hover:bg-accent-50 hover:border-accent-200 transition-all"
              >
                Go to Job Management Center
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Modals ────────────────────────────────────────────────── */}
      <AdDetailsModal
        isOpen={!!selectedAdDetail}
        onClose={() => setSelectedAdDetail(null)}
        advertisement={selectedAdDetail}
        onViewDocument={(src) => setPreviewDoc({ src, type: 'document' })}
      />
      {previewDoc && (
        <PreviewModal
          preview={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </div>
  );
};

export default Home;
