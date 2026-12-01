import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { FaBrain, FaChevronDown, FaCheckCircle, FaExclamationTriangle, FaTimesCircle } from 'react-icons/fa';
import { skillGapAPI, employeeAPI, roleAPI } from '../../services/api';

const ACTION_CONFIG = {
  ready: {
    icon: FaCheckCircle,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    label: 'Role Ready',
    description: 'The employee meets or exceeds the requirements for this role.',
  },
  upskill: {
    icon: FaExclamationTriangle,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    label: 'Upskilling Required',
    description: 'The employee needs targeted training before transitioning to this role.',
  },
  hire: {
    icon: FaTimesCircle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200',
    label: 'External Hire Recommended',
    description: 'The skill gap is too large. Consider external recruitment for this role.',
  },
};

export default function JobPrediction() {
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [predicting, setPredicting] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([employeeAPI.getAll(), roleAPI.getAll()])
      .then(([e, r]) => {
        setEmployees(e.data.data || e.data || []);
        setRoles(r.data.data || r.data || []);
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const handlePredict = async () => {
    if (!selectedEmployee || !selectedRole) {
      toast.error('Select both employee and target role');
      return;
    }
    setPredicting(true);
    setResult(null);
    try {
      const { data } = await skillGapAPI.predictRecommendation({
        employeeId: selectedEmployee,
        targetRoleId: selectedRole,
      });
      setResult(data.data || data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Prediction failed — ensure Python engine is running');
    } finally {
      setPredicting(false);
    }
  };

  const action = result?.action && ACTION_CONFIG[result.action];

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Job Readiness Prediction</h1>
        <p className="text-sm text-gray-500 mt-1">
          ML-powered recommendation: hire, upskill, or ready — based on employee skill profile.
        </p>
      </div>

      {/* Input panel */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
            <div className="relative">
              <select
                value={selectedEmployee}
                onChange={(e) => { setSelectedEmployee(e.target.value); setResult(null); }}
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none"
              >
                <option value="">Select employee…</option>
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.name || e.employee_id}
                  </option>
                ))}
              </select>
              <FaChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={12} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Target Role</label>
            <div className="relative">
              <select
                value={selectedRole}
                onChange={(e) => { setSelectedRole(e.target.value); setResult(null); }}
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none"
              >
                <option value="">Select role…</option>
                {roles.map((r) => (
                  <option key={r._id} value={r._id}>{r.name}</option>
                ))}
              </select>
              <FaChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={12} />
            </div>
          </div>
        </div>

        <button
          onClick={handlePredict}
          disabled={predicting || !selectedEmployee || !selectedRole}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-secondary-600 text-white rounded-xl font-semibold hover:from-primary-700 hover:to-secondary-700 disabled:opacity-50 transition-all"
        >
          <FaBrain size={18} />
          {predicting ? 'Predicting…' : 'Run Prediction'}
        </button>

        {predicting && (
          <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
            <div className="spinner" />
            <span>Running ML model — this may take a few seconds…</span>
          </div>
        )}
      </div>

      {/* Result */}
      {result && action && (
        <div className={`rounded-2xl border p-6 ${action.bg} ${action.border}`}>
          <div className="flex items-start gap-4 mb-6">
            <action.icon size={36} className={action.color} />
            <div>
              <h2 className={`text-xl font-bold ${action.color}`}>{action.label}</h2>
              <p className="text-gray-600 text-sm mt-1">{action.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 text-center shadow-sm">
              <p className="text-3xl font-bold text-gray-900">
                {Math.round((result.confidence || 0) * 100)}%
              </p>
              <p className="text-xs text-gray-500 mt-1">Model Confidence</p>
            </div>
            <div className="bg-white rounded-xl p-4 text-center shadow-sm">
              <p className="text-3xl font-bold text-gray-900">
                {Math.round((result.readinessScore || result.overallReadiness || 0) * 100)}%
              </p>
              <p className="text-xs text-gray-500 mt-1">Readiness Score</p>
            </div>
          </div>

          {result.missingSkills?.length > 0 && (
            <div className="bg-white rounded-xl p-4 shadow-sm mb-4">
              <h3 className="font-semibold text-gray-700 mb-3 text-sm">Missing / Insufficient Skills</h3>
              <div className="flex flex-wrap gap-2">
                {result.missingSkills.map((s, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium"
                  >
                    {typeof s === 'string' ? s : s.skillName || s.skill}
                    {s.gap ? ` (gap: ${s.gap})` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          {result.recommendations?.length > 0 && (
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <h3 className="font-semibold text-gray-700 mb-3 text-sm">Recommended Training</h3>
              <ul className="space-y-1">
                {result.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-primary-500 mt-0.5">•</span>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {result && !action && (
        <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6">
          <pre className="text-xs text-gray-600 overflow-auto">{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
