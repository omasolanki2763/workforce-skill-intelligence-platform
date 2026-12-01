import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { roleAPI, departmentAPI } from '../../utils/api';
import {
  FaBriefcase,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaSpinner,
  FaSearch,
} from 'react-icons/fa';

const ROLE_LEVELS = ['Director', 'Deputy Director', 'Manager', 'Team Lead', 'Executive', 'Assistant', 'Consultant'];
const EMPLOYMENT_TYPES = ['Permanent', 'Contract', 'Consultant'];
const ACCESS_LEVELS = ['Read', 'Write', 'Approve', 'Admin'];
const MODULES = ['HR', 'Projects', 'Goals', 'Reports', 'Admin Panel'];
const EVAL_FREQ = ['Quarterly', 'Half-Yearly', 'Annual'];
const DECISION_AUTH = ['Strategic', 'Operational', 'Execution Only'];

const RoleMaster = () => {
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form, setForm] = useState({
    title: '',
    roleLevel: 'Executive',
    department: '',
    reportsTo: '',
    employmentType: 'Permanent',
    roleSummary: '',
    keyResponsibilities: [''],
    keyDeliverables: '',
    decisionAuthority: 'Operational',
    minimumEducation: '',
    preferredEducation: '',
    certificationsRequired: '',
    minimumExperienceYears: 0,
    technicalSkills: [],
    softSkills: [],
    linkedKpis: [],
    evaluationFrequency: 'Annual',
    accessLevel: 'Read',
    moduleAccess: [],
    status: 'Active',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [roleRes, deptRes] = await Promise.all([roleAPI.getAll(), departmentAPI.getAll()]);
      setRoles(roleRes.data?.data || []);
      setDepartments(deptRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title?.trim()) {
      toast.error('Role title is required');
      return;
    }
    if (!form.department) {
      toast.error('Department is required');
      return;
    }
    try {
      const payload = {
        ...form,
        keyResponsibilities: form.keyResponsibilities.filter(Boolean),
        reportsTo: form.reportsTo || undefined,
      };
      if (editingRole) {
        await roleAPI.update(editingRole._id, payload);
        toast.success('Role updated');
      } else {
        await roleAPI.create(payload);
        toast.success('Role created');
      }
      setShowForm(false);
      setEditingRole(null);
      resetForm();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    }
  };

  const resetForm = () => {
    setForm({
      title: '',
      roleLevel: 'Executive',
      department: '',
      reportsTo: '',
      employmentType: 'Permanent',
      roleSummary: '',
      keyResponsibilities: [''],
      keyDeliverables: '',
      decisionAuthority: 'Operational',
      minimumEducation: '',
      preferredEducation: '',
      certificationsRequired: '',
      minimumExperienceYears: 0,
      technicalSkills: [],
      softSkills: [],
      linkedKpis: [],
      evaluationFrequency: 'Annual',
      accessLevel: 'Read',
      moduleAccess: [],
      status: 'Active',
    });
  };

  const handleDelete = async (role) => {
    if (!window.confirm(`Archive role "${role.title}"?`)) return;
    try {
      await roleAPI.delete(role._id);
      toast.success('Role archived');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const addResp = () => setForm((p) => ({ ...p, keyResponsibilities: [...p.keyResponsibilities, ''] }));
  const updateResp = (i, v) => setForm((p) => ({
    ...p,
    keyResponsibilities: p.keyResponsibilities.map((r, j) => (j === i ? v : r)),
  }));
  const removeResp = (i) => setForm((p) => ({
    ...p,
    keyResponsibilities: p.keyResponsibilities.filter((_, j) => j !== i),
  }));

  const filtered = roles.filter(
    (r) =>
      !r.is_deleted &&
      (r.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.code?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
          <FaBriefcase className="text-primary-600" />
          Role Master
        </h1>
        <p className="text-gray-600 mt-1">Define roles with hierarchy, qualifications, and access control</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-white/70 text-sm" />
            <input
              type="text"
              placeholder="Search roles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/60 text-sm"
            />
          </div>
          <button
            onClick={() => { setEditingRole(null); resetForm(); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium"
          >
            <FaPlus /> Add Role
          </button>
        </div>

        {showForm && (
          <div className="p-6 border-b border-gray-100 bg-blue-50 max-h-[70vh] overflow-y-auto">
            <h3 className="text-sm font-semibold text-blue-700 mb-4">{editingRole ? 'Edit Role' : 'New Role'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Role Title *</label>
                  <input type="text" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Role Level *</label>
                  <select value={form.roleLevel} onChange={(e) => setForm((p) => ({ ...p, roleLevel: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {ROLE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Department *</label>
                  <select value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                    <option value="">Select</option>
                    {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Reports To</label>
                  <select value={form.reportsTo} onChange={(e) => setForm((p) => ({ ...p, reportsTo: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">None</option>
                    {roles.filter((r) => r._id !== editingRole?._id).map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Employment Type</label>
                  <select value={form.employmentType} onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Decision Authority</label>
                  <select value={form.decisionAuthority} onChange={(e) => setForm((p) => ({ ...p, decisionAuthority: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {DECISION_AUTH.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Access Level</label>
                  <select value={form.accessLevel} onChange={(e) => setForm((p) => ({ ...p, accessLevel: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {ACCESS_LEVELS.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Evaluation Frequency</label>
                  <select value={form.evaluationFrequency} onChange={(e) => setForm((p) => ({ ...p, evaluationFrequency: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {EVAL_FREQ.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Role Summary</label>
                <textarea value={form.roleSummary} onChange={(e) => setForm((p) => ({ ...p, roleSummary: e.target.value }))} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Key Responsibilities</label>
                {form.keyResponsibilities.map((r, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input type="text" value={r} onChange={(e) => updateResp(i, e.target.value)} placeholder={`Responsibility ${i + 1}`} className="flex-1 px-3 py-2 border rounded-lg text-sm" />
                    <button type="button" onClick={() => removeResp(i)} className="px-2 text-red-600">×</button>
                  </div>
                ))}
                <button type="button" onClick={addResp} className="text-sm text-blue-600">+ Add</button>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Technical Skills (comma-separated)</label>
                <input type="text" value={form.technicalSkills.join(', ')} onChange={(e) => setForm((p) => ({ ...p, technicalSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) }))} placeholder="e.g. Python, SQL" className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Soft Skills (comma-separated)</label>
                <input type="text" value={form.softSkills.join(', ')} onChange={(e) => setForm((p) => ({ ...p, softSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) }))} placeholder="e.g. Communication" className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Module Access</label>
                <div className="flex flex-wrap gap-2">
                  {MODULES.map((m) => (
                    <label key={m} className="flex items-center gap-1">
                      <input type="checkbox" checked={form.moduleAccess.includes(m)} onChange={(e) => setForm((p) => ({ ...p, moduleAccess: e.target.checked ? [...p.moduleAccess, m] : p.moduleAccess.filter((x) => x !== m) }))} />
                      <span className="text-sm">{m}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"><FaSave /> Save</button>
                <button type="button" onClick={() => { setShowForm(false); setEditingRole(null); }} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm">Cancel</button>
              </div>
            </form>
          </div>
        )}

        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12"><FaSpinner className="animate-spin text-2xl text-blue-600" /></div>
          ) : (
            <div className="space-y-1">
              {filtered.map((r) => (
                <div key={r._id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 group">
                  <div>
                    <span className="font-medium text-gray-800">{r.title}</span>
                    {r.code && <span className="ml-2 text-xs text-gray-500">{r.code}</span>}
                    {r.department?.name && <span className="ml-2 px-2 py-0.5 bg-gray-100 text-xs rounded">{r.department.name}</span>}
                    {r.roleLevel && <span className="ml-2 text-xs text-gray-500">{r.roleLevel}</span>}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                    <button onClick={() => { setEditingRole(r); setForm({ title: r.title, roleLevel: r.roleLevel || 'Executive', department: r.department?._id || r.department, reportsTo: r.reportsTo?._id || r.reportsTo || '', employmentType: r.employmentType || 'Permanent', roleSummary: r.roleSummary || '', keyResponsibilities: r.keyResponsibilities?.length ? r.keyResponsibilities : [''], keyDeliverables: r.keyDeliverables || '', decisionAuthority: r.decisionAuthority || 'Operational', minimumEducation: r.minimumEducation || '', preferredEducation: r.preferredEducation || '', certificationsRequired: r.certificationsRequired || '', minimumExperienceYears: r.minimumExperienceYears || 0, technicalSkills: r.technicalSkills || [], softSkills: r.softSkills || [], linkedKpis: r.linkedKpis || [], evaluationFrequency: r.evaluationFrequency || 'Annual', accessLevel: r.accessLevel || 'Read', moduleAccess: r.moduleAccess || [], status: r.status || 'Active' }); setShowForm(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><FaEdit /></button>
                    <button onClick={() => handleDelete(r)} className="p-2 text-red-600 hover:bg-red-50 rounded"><FaTrash /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RoleMaster;
