import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { ResponsiveHeatMap } from '@nivo/heatmap';
import { skillGapAPI, employeeAPI, departmentAPI } from '../../services/api';

export default function SkillGapDashboard() {
  const [matrix, setMatrix] = useState([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [filterDept, setFilterDept] = useState('');
  const [employees, setEmployees] = useState([]);
  const [computing, setComputing] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [gapResult, setGapResult] = useState(null);

  useEffect(() => {
    Promise.all([departmentAPI.getAll(), employeeAPI.getAll()])
      .then(([d, e]) => {
        setDepartments(d.data.data || d.data || []);
        setEmployees(e.data.data || e.data || []);
      })
      .catch(() => toast.error('Failed to load data'));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (filterDept) params.department = filterDept;
    skillGapAPI.getMatrix(params)
      .then(({ data }) => setMatrix(data.data || []))
      .catch(() => setMatrix([]))
      .finally(() => setLoading(false));
  }, [filterDept]);

  const handleComputeGap = async () => {
    if (!selectedEmployee || !selectedRole) {
      toast.error('Select both employee and role');
      return;
    }
    setComputing(true);
    try {
      const { data } = await skillGapAPI.compute({
        employeeId: selectedEmployee,
        targetRoleId: selectedRole,
      });
      setGapResult(data.data || data);
      toast.success('Skill gap computed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Computation failed');
    } finally {
      setComputing(false);
    }
  };

  // Transform matrix for Nivo HeatMap
  const heatmapData = matrix.slice(0, 15).map((row) => ({
    id: row.employee?.name || row.employeeId || 'Unknown',
    data: (row.skills || []).slice(0, 10).map((s) => ({
      x: s.skillName || s.skill,
      y: s.proficiencyLevel || 0,
    })),
  }));

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Skill Gap Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Visualize workforce skill coverage and gaps across roles
        </p>
      </div>

      {/* Department filter */}
      <div className="flex gap-3 mb-6">
        <select
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">All Departments</option>
          {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
      </div>

      {/* Heatmap */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <h2 className="font-semibold text-gray-800 mb-4">Employee × Skill Proficiency Matrix</h2>
        {loading ? (
          <div className="h-64 flex items-center justify-center text-gray-400">Loading matrix…</div>
        ) : heatmapData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-gray-400">
            No skill data available. Run self-assessments or upload resumes first.
          </div>
        ) : (
          <div style={{ height: 400 }}>
            <ResponsiveHeatMap
              data={heatmapData}
              margin={{ top: 60, right: 90, bottom: 60, left: 150 }}
              valueFormat=">-.1f"
              axisTop={{ tickSize: 5, tickPadding: 5, tickRotation: -45 }}
              axisLeft={{ tickSize: 5, tickPadding: 5 }}
              colors={{ type: 'sequential', scheme: 'blues', minValue: 0, maxValue: 10 }}
              emptyColor="#f1f5f9"
              legends={[
                {
                  anchor: 'bottom',
                  translateX: 0,
                  translateY: 30,
                  length: 400,
                  thickness: 8,
                  direction: 'row',
                  tickPosition: 'after',
                  tickSize: 3,
                  title: 'Proficiency Level →',
                  titleOffset: 4,
                },
              ]}
            />
          </div>
        )}
      </div>

      {/* Gap Computer */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-800 mb-4">Compute Individual Skill Gap</h2>
        <div className="flex gap-3 flex-wrap mb-4">
          <select
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
            className="flex-1 min-w-48 px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Select Employee…</option>
            {employees.map((e) => (
              <option key={e._id} value={e._id}>{e.name || e.employee_id}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Target Role ID (from Role Master)"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="flex-1 min-w-48 px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button
            onClick={handleComputeGap}
            disabled={computing}
            className="px-4 py-2 bg-primary-600 text-white rounded-xl text-sm hover:bg-primary-700 disabled:opacity-50"
          >
            {computing ? 'Computing…' : 'Compute Gap'}
          </button>
        </div>

        {gapResult && (
          <div className="mt-4 p-4 bg-gray-50 rounded-xl">
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <p className="text-3xl font-bold text-primary-600">
                  {Math.round((gapResult.overallReadiness || 0) * 100)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">Overall Readiness</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-emerald-600">
                  {gapResult.matchedSkills?.length || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">Matched Skills</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-red-500">
                  {gapResult.missingSkills?.length || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">Skill Gaps</p>
              </div>
            </div>

            {gapResult.missingSkills?.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Missing / Below Threshold</p>
                <div className="flex flex-wrap gap-2">
                  {gapResult.missingSkills.map((s, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium"
                    >
                      {s.skillName || s} {s.gap ? `(gap: ${s.gap})` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
