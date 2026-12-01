import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { FaSave, FaChevronDown } from 'react-icons/fa';
import { skillGapAPI, skillFrameworkAPI, roleAPI, employeeAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SelfAssessment() {
  const { user } = useAuth();
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [framework, setFramework] = useState(null);
  const [assessments, setAssessments] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [employee, setEmployee] = useState(null);

  useEffect(() => {
    roleAPI.getAll()
      .then(({ data }) => setRoles(data.data || data || []))
      .catch(() => toast.error('Failed to load roles'));

    // Try to load linked employee
    if (user?._id) {
      employeeAPI.getAll()
        .then(({ data }) => {
          const emps = data.data || data || [];
          const linked = emps.find((e) => e.userId?.toString() === user._id?.toString());
          if (linked) setEmployee(linked);
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!selectedRole) { setFramework(null); return; }
    setLoading(true);
    skillFrameworkAPI.getByRole(selectedRole)
      .then(({ data }) => {
        const fw = Array.isArray(data.data || data)
          ? (data.data || data)[0]
          : data.data || data || null;
        setFramework(fw);

        // Pre-populate with existing proficiency if employee linked
        if (fw && employee?.skills?.length) {
          const pre = {};
          for (const s of fw.skills || []) {
            const skillId = s.skill?._id || s.skill;
            const existing = employee.skills.find(
              (es) => (es.skill?._id || es.skill)?.toString() === skillId?.toString()
            );
            pre[skillId] = existing?.proficiencyLevel || 1;
          }
          setAssessments(pre);
        } else {
          setAssessments({});
        }
      })
      .catch(() => toast.error('No framework found for this role'))
      .finally(() => setLoading(false));
  }, [selectedRole, employee]);

  const handleSlider = (skillId, value) => {
    setAssessments((prev) => ({ ...prev, [skillId]: Number(value) }));
  };

  const handleSubmit = async () => {
    if (!framework) return;
    if (!employee) {
      toast.error('No linked employee profile found. Contact admin.');
      return;
    }
    setSaving(true);
    try {
      const skills = Object.entries(assessments).map(([skill, proficiencyLevel]) => ({
        skill,
        proficiencyLevel,
        selfAssessed: true,
      }));
      await skillGapAPI.selfAssessment(employee._id, skills);
      toast.success('Self-assessment submitted successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submit failed');
    } finally {
      setSaving(false);
    }
  };

  const getColor = (level, required) => {
    if (level >= required) return 'bg-emerald-500';
    if (level >= required * 0.7) return 'bg-amber-400';
    return 'bg-red-400';
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Self Assessment</h1>
        <p className="text-sm text-gray-500 mt-1">
          Rate your proficiency for each skill required in your target role.
        </p>
      </div>

      {/* Role selector */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Target Role
        </label>
        <div className="relative">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none"
          >
            <option value="">Choose a role…</option>
            {roles.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
          </select>
          <FaChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
        </div>
      </div>

      {loading && (
        <div className="text-center py-12 text-gray-400">Loading framework…</div>
      )}

      {!loading && selectedRole && !framework && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center">
          <p className="text-amber-700 text-sm">No skill framework defined for this role yet.</p>
        </div>
      )}

      {framework && !loading && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-semibold text-gray-800">{framework.name}</h2>
              <p className="text-xs text-gray-500">v{framework.version} · {framework.skills?.length} skills</p>
            </div>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 text-sm"
            >
              <FaSave size={14} />
              {saving ? 'Submitting…' : 'Submit Assessment'}
            </button>
          </div>

          <div className="space-y-6">
            {(framework.skills || []).map((s) => {
              const skillId = s.skill?._id || s.skill;
              const skillName = s.skill?.name || s.skillName || 'Unknown Skill';
              const current = assessments[skillId] || 1;
              const required = s.requiredProficiency || 5;

              return (
                <div key={skillId} className="border border-gray-100 rounded-xl p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-medium text-gray-800">{skillName}</p>
                      <div className="flex gap-2 mt-0.5">
                        <span className="text-xs text-gray-500">Required: {required}/10</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                          s.importance === 'Critical' ? 'bg-red-100 text-red-700' :
                          s.importance === 'High' ? 'bg-orange-100 text-orange-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {s.importance}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-gray-900">{current}</span>
                      <span className="text-sm text-gray-400">/10</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={current}
                    onChange={(e) => handleSlider(skillId, e.target.value)}
                    className="w-full accent-primary-600"
                  />

                  {/* Gap bar */}
                  <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${getColor(current, required)}`}
                      style={{ width: `${(current / 10) * 100}%` }}
                    />
                  </div>
                  {current < required && (
                    <p className="text-xs text-amber-600 mt-1">
                      Gap: {required - current} point{required - current !== 1 ? 's' : ''} below requirement
                    </p>
                  )}
                  {current >= required && (
                    <p className="text-xs text-emerald-600 mt-1">Meets requirement</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
