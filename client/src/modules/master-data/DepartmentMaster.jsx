import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import {
  departmentAPI,
  departmentTypeAPI,
  departmentHeadAPI,
  employeeAPI,
} from '../../utils/api';
import {
  FaBuilding,
  FaPlus,
  FaEdit,
  FaTrash,
  FaTimes,
  FaSave,
  FaChevronRight,
  FaChevronDown,
  FaUserTie,
  FaSpinner,
  FaSearch,
  FaChartLine,
} from 'react-icons/fa';

const DepartmentMaster = () => {
  const [departments, setDepartments] = useState([]);
  const [departmentTypes, setDepartmentTypes] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [view, setView] = useState('list'); // list | tree | dashboard
  const [financialYear, setFinancialYear] = useState(new Date().getFullYear().toString());
  const [quarter, setQuarter] = useState('Q1');

  const [showForm, setShowForm] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState({
    name: '',
    shortName: '',
    parent: '',
    departmentType: '',
    description: '',
    officeLocation: '',
    status: 'Active',
    goalTrackingEnabled: true,
    kpiMeasurementType: 'Mixed',
  });

  const [showHeadModal, setShowHeadModal] = useState(false);
  const [selectedDeptForHead, setSelectedDeptForHead] = useState(null);
  const [heads, setHeads] = useState([]);
  const [headForm, setHeadForm] = useState({
    employee: '',
    effectiveFrom: new Date().toISOString().split('T')[0],
    tenureEnd: '',
    isActingHead: false,
    reportingTo: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [deptRes, typeRes, empRes] = await Promise.all([
        departmentAPI.getAll(),
        departmentTypeAPI.getAll(),
        employeeAPI.getAll(),
      ]);
      setDepartments(deptRes.data?.data || []);
      setDepartmentTypes(typeRes.data?.data || []);
      setEmployees(empRes.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchHeads = async (deptId) => {
    try {
      const res = await departmentHeadAPI.getAll({ department: deptId });
      setHeads(res.data?.data || []);
    } catch (err) {
      toast.error('Failed to load department heads');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name?.trim()) {
      toast.error('Department name is required');
      return;
    }
    try {
      const payload = { ...form, parent: form.parent || undefined, departmentType: form.departmentType || undefined };
      if (editingDept) {
        await departmentAPI.update(editingDept._id, payload);
        toast.success('Department updated');
      } else {
        await departmentAPI.create(payload);
        toast.success('Department created');
      }
      setShowForm(false);
      setEditingDept(null);
      setForm({ name: '', shortName: '', parent: '', departmentType: '', description: '', officeLocation: '', status: 'Active', goalTrackingEnabled: true, kpiMeasurementType: 'Mixed' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Soft delete "${dept.name}"?`)) return;
    try {
      await departmentAPI.delete(dept._id);
      toast.success('Department archived');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const openAssignHead = (dept) => {
    setSelectedDeptForHead(dept);
    setShowHeadModal(true);
    setHeadForm({ employee: '', effectiveFrom: new Date().toISOString().split('T')[0], tenureEnd: '', isActingHead: false, reportingTo: '' });
    fetchHeads(dept._id);
  };

  const handleHeadSubmit = async (e) => {
    e.preventDefault();
    if (!headForm.employee || !headForm.effectiveFrom) {
      toast.error('Employee and Effective From are required');
      return;
    }
    try {
      await departmentHeadAPI.create({
        department: selectedDeptForHead._id,
        employee: headForm.employee,
        effectiveFrom: headForm.effectiveFrom,
        tenureEnd: headForm.tenureEnd || undefined,
        isActingHead: headForm.isActingHead,
        reportingTo: headForm.reportingTo || undefined,
      });
      toast.success('Department head assigned');
      fetchHeads(selectedDeptForHead._id);
      setHeadForm({ employee: '', effectiveFrom: new Date().toISOString().split('T')[0], tenureEnd: '', isActingHead: false, reportingTo: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    }
  };

  const filtered = departments.filter(
    (d) =>
      !d.is_deleted &&
      (d.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.code?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
          <FaBuilding className="text-primary-600" />
          Department Master
        </h1>
        <p className="text-gray-600 mt-1">Manage departments, hierarchy, and department heads</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => setView('list')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${view === 'list' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          List View
        </button>
        <button
          onClick={() => setView('tree')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${view === 'tree' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          Tree View
        </button>
        <button
          onClick={() => setView('dashboard')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${view === 'dashboard' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          <FaChartLine className="inline mr-1" />
          Dashboard
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-white/70 text-sm" />
            <input
              type="text"
              placeholder="Search departments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/60 text-sm"
            />
          </div>
          <button
            onClick={() => {
              setEditingDept(null);
              setForm({ name: '', shortName: '', parent: '', departmentType: '', description: '', officeLocation: '', status: 'Active', goalTrackingEnabled: true, kpiMeasurementType: 'Mixed' });
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium"
          >
            <FaPlus /> Add Department
          </button>
        </div>

        {showForm && (
          <div className="p-6 border-b border-gray-100 bg-primary-50">
            <h3 className="text-sm font-semibold text-primary-700 mb-4">{editingDept ? 'Edit Department' : 'New Department'}</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Department Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Short Name</label>
                <input
                  type="text"
                  value={form.shortName}
                  onChange={(e) => setForm((p) => ({ ...p, shortName: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Parent Department</label>
                <select
                  value={form.parent}
                  onChange={(e) => setForm((p) => ({ ...p, parent: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="">None</option>
                  {filtered.filter((d) => d._id !== editingDept?._id).map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Department Type</label>
                <select
                  value={form.departmentType}
                  onChange={(e) => setForm((p) => ({ ...p, departmentType: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="">Select</option>
                  {departmentTypes.map((t) => (
                    <option key={t._id} value={t._id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Office Location</label>
                <input
                  type="text"
                  value={form.officeLocation}
                  onChange={(e) => setForm((p) => ({ ...p, officeLocation: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="md:col-span-2 flex gap-2">
                <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium">
                  <FaSave /> {editingDept ? 'Update' : 'Create'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setEditingDept(null); }} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12"><FaSpinner className="animate-spin text-2xl text-primary-600" /></div>
          ) : view === 'list' ? (
            <div className="space-y-1">
              {filtered.map((d) => (
                <div
                  key={d._id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 group"
                >
                  <div>
                    <span className="font-medium text-gray-800">{d.name}</span>
                    {d.code && <span className="ml-2 text-xs text-gray-500">{d.code}</span>}
                    {d.departmentType?.name && (
                      <span className="ml-2 px-2 py-0.5 bg-gray-100 text-xs rounded">{d.departmentType.name}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                    <button onClick={() => openAssignHead(d)} className="p-2 text-blue-600 hover:bg-blue-50 rounded" title="Assign head"><FaUserTie /></button>
                    <button onClick={() => { setEditingDept(d); setForm({ name: d.name, shortName: d.shortName || '', parent: d.parent?._id || d.parent || '', departmentType: d.departmentType?._id || d.departmentType || '', description: d.description || '', officeLocation: d.officeLocation || '', status: d.status || 'Active', goalTrackingEnabled: d.goalTrackingEnabled !== false, kpiMeasurementType: d.kpiMeasurementType || 'Mixed' }); setShowForm(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><FaEdit /></button>
                    <button onClick={() => handleDelete(d)} className="p-2 text-red-600 hover:bg-red-50 rounded"><FaTrash /></button>
                  </div>
                </div>
              ))}
            </div>
          ) : view === 'tree' ? (
            <DepartmentTree
              departments={filtered}
              onEdit={(d) => { setEditingDept(d); setForm({ name: d.name, shortName: d.shortName || '', parent: d.parent?._id || d.parent || '', departmentType: d.departmentType?._id || d.departmentType || '', description: d.description || '', officeLocation: d.officeLocation || '', status: d.status || 'Active', goalTrackingEnabled: d.goalTrackingEnabled !== false, kpiMeasurementType: d.kpiMeasurementType || 'Mixed' }); setShowForm(true); }}
              onAssignHead={openAssignHead}
              onDelete={handleDelete}
            />
          ) : (
            <DepartmentDashboard
              departments={filtered}
              financialYear={financialYear}
              quarter={quarter}
              setFinancialYear={setFinancialYear}
              setQuarter={setQuarter}
            />
          )}
        </div>
      </div>

      {showHeadModal && selectedDeptForHead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800">Assign Department Head — {selectedDeptForHead.name}</h3>
              <form onSubmit={handleHeadSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employee *</label>
                  <select
                    value={headForm.employee}
                    onChange={(e) => setHeadForm((p) => ({ ...p, employee: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  >
                    <option value="">Select Employee</option>
                    {employees.map((e) => (
                      <option key={e._id} value={e._id}>{e.fullName} ({e.employeeCode})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Effective From *</label>
                    <input type="date" value={headForm.effectiveFrom} onChange={(e) => setHeadForm((p) => ({ ...p, effectiveFrom: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tenure End</label>
                    <input type="date" value={headForm.tenureEnd} onChange={(e) => setHeadForm((p) => ({ ...p, tenureEnd: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={headForm.isActingHead} onChange={(e) => setHeadForm((p) => ({ ...p, isActingHead: e.target.checked }))} />
                  <span className="text-sm">Acting Head</span>
                </label>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium">Assign</button>
                  <button type="button" onClick={() => setShowHeadModal(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm">Close</button>
                </div>
              </form>
              {heads.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">History</h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {heads.map((h) => (
                      <div key={h._id} className="flex justify-between text-sm bg-gray-50 p-2 rounded">
                        <span>{h.employee?.fullName}</span>
                        <span className="text-gray-500">{new Date(h.effectiveFrom).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function DepartmentTree({ departments, onEdit, onAssignHead, onDelete }) {
  const parentMatches = (d, pid) => {
    const p = d.parent?._id || d.parent;
    return (pid ? p?.toString() === pid?.toString() : !p);
  };
  const buildTree = (parentId = null) =>
    departments
      .filter((d) => parentMatches(d, parentId))
      .map((d) => (
        <div key={d._id} className="ml-4 border-l-2 border-gray-200 pl-4 py-2">
          <div className="flex items-center justify-between group">
            <span className="font-medium">{d.name} {d.code && <span className="text-xs text-gray-500">({d.code})</span>}</span>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100">
              <button onClick={() => onAssignHead(d)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><FaUserTie /></button>
              <button onClick={() => onEdit(d)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><FaEdit /></button>
              <button onClick={() => onDelete(d)} className="p-1 text-red-600 hover:bg-red-50 rounded"><FaTrash /></button>
            </div>
          </div>
          {buildTree(d._id)}
        </div>
      ));

  const roots = departments.filter((d) => !d.parent?._id && !d.parent);
  return (
    <div>
      {roots.length === 0 ? (
        <p className="text-gray-500">No departments</p>
      ) : (
        roots.map((d) => (
          <div key={d._id} className="border-l-2 border-primary-300 pl-4 py-2">
            <div className="flex items-center justify-between group">
              <span className="font-semibold">{d.name} {d.code && <span className="text-xs text-gray-500">({d.code})</span>}</span>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                <button onClick={() => onAssignHead(d)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><FaUserTie /></button>
                <button onClick={() => onEdit(d)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><FaEdit /></button>
                <button onClick={() => onDelete(d)} className="p-1 text-red-600 hover:bg-red-50 rounded"><FaTrash /></button>
              </div>
            </div>
            {buildTree(d._id)}
          </div>
        ))
      )}
    </div>
  );
}

function DepartmentDashboard({ departments, financialYear, setFinancialYear, quarter, setQuarter }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await departmentAPI.getDashboard({ financialYear, quarter });
        setData(res.data?.data || []);
      } catch {
        setData([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [financialYear, quarter]);

  const list = data.length > 0 ? data : departments.map((d) => {
    const total = (d.totalAssignedProjects || 0) + (d.totalAssignedTasks || 0) || 1;
    const completed = (d.totalCompletedProjects || 0) + (d.totalCompletedTasks || 0);
    const pct = Math.round((completed / total) * 100);
    return { ...d, achievementPercent: pct, statusIndicator: pct >= 80 ? 'On Track' : pct >= 50 ? 'Moderate' : 'Needs Attention' };
  });

  return (
    <div>
      <div className="flex gap-4 mb-4">
        <div>
          <label className="block text-xs text-gray-600 mb-1">Financial Year</label>
          <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            {[2023, 2024, 2025, 2026].map((y) => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Quarter</label>
          <select value={quarter} onChange={(e) => setQuarter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            {['Q1', 'Q2', 'Q3', 'Q4'].map((q) => (
              <option key={q} value={q}>{q}</option>
            ))}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="flex justify-center py-8"><FaSpinner className="animate-spin text-xl text-primary-600" /></div>
      ) : (
        <div className="grid gap-4">
          {list.map((d) => (
            <div key={d._id} className="p-4 border rounded-lg bg-gray-50">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-semibold text-gray-800">{d.name}</h4>
                  <p className="text-sm text-gray-500">{d.departmentHead?.fullName || d.departmentType?.name || '—'}</p>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  d.statusIndicator === 'On Track' ? 'bg-green-100 text-green-800' :
                  d.statusIndicator === 'Moderate' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                }`}>
                  {d.statusIndicator === 'On Track' && '🟢'} {d.statusIndicator === 'Moderate' && '🟡'} {d.statusIndicator === 'Needs Attention' && '🔴'} {d.statusIndicator}
                </span>
              </div>
              <div className="mt-2 flex gap-4 text-sm text-gray-600">
                <span>Projects: {d.totalCompletedProjects || 0}/{d.totalAssignedProjects || 0}</span>
                <span>Tasks: {d.totalCompletedTasks || 0}/{d.totalAssignedTasks || 0}</span>
                <span className="font-medium">Achievement: {d.achievementPercent || 0}%</span>
              </div>
              <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-primary-500 rounded-full" style={{ width: `${Math.min(d.achievementPercent || 0, 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DepartmentMaster;
