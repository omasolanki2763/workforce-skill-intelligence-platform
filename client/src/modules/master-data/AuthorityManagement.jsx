import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import {
  authorityAPI,
  authorityAssignmentAPI,
  departmentAPI,
  roleAPI,
  employeeAPI,
} from '../../utils/api';
import {
  FaShieldAlt,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaSpinner,
  FaUserShield,
  FaChartPie,
} from 'react-icons/fa';

import RolePermissions from './RolePermissions';
import EmployeeOverrides from './EmployeeOverrides';
import ComplianceDashboard from './ComplianceDashboard';

const SCOPE_OPTIONS = ['Organization Level', 'Department Level', 'Role Level', 'Employee Specific'];
const ASSIGNEE_TYPES = ['Role', 'Employee', 'Department Head', 'Acting Head'];
const STATUS_OPTIONS = ['Active', 'Suspended', 'Revoked'];

const AuthorityManagement = () => {
  const [authorities, setAuthorities] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('authorities'); // authorities | assignments

  const [showAuthForm, setShowAuthForm] = useState(false);
  const [editingAuth, setEditingAuth] = useState(null);
  const [authForm, setAuthForm] = useState({
    name: '',
    code: '',
    category: '',
    description: '',
    applicableScope: 'Department Level',
    status: 'Active',
    linkedDepartment: '',
    linkedRole: '',
    financialApprovalLimit: '',
    maxDelegationLevel: 1,
    canDelegate: false,
  });

  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignForm, setAssignForm] = useState({
    authority: '',
    assigneeType: 'Role',
    role: '',
    employee: '',
    departmentHead: '',
    effectiveFrom: new Date().toISOString().split('T')[0],
    expiryDate: '',
    justificationNote: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [authRes, assignRes, catRes, deptRes, roleRes, empRes] = await Promise.all([
        authorityAPI.getAll(),
        authorityAssignmentAPI.getAll(),
        authorityAPI.getCategories(),
        departmentAPI.getAll(),
        roleAPI.getAll(),
        employeeAPI.getAll(),
      ]);
      setAuthorities(authRes.data?.data || []);
      setAssignments(assignRes.data?.data || []);
      setCategories(catRes.data?.data || []);
      setDepartments(deptRes.data?.data || []);
      setRoles(roleRes.data?.data || []);
      setEmployees(empRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!authForm.name?.trim()) {
      toast.error('Authority name is required');
      return;
    }
    try {
      const payload = {
        ...authForm,
        category: authForm.category || undefined,
        linkedDepartment: authForm.linkedDepartment || undefined,
        linkedRole: authForm.linkedRole || undefined,
        financialApprovalLimit: authForm.financialApprovalLimit ? Number(authForm.financialApprovalLimit) : undefined,
      };
      if (editingAuth) {
        await authorityAPI.update(editingAuth._id, payload);
        toast.success('Authority updated');
      } else {
        await authorityAPI.create(payload);
        toast.success('Authority created');
      }
      setShowAuthForm(false);
      setEditingAuth(null);
      resetAuthForm();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    }
  };

  const resetAuthForm = () => {
    setAuthForm({
      name: '',
      code: '',
      category: '',
      description: '',
      applicableScope: 'Department Level',
      status: 'Active',
      linkedDepartment: '',
      linkedRole: '',
      financialApprovalLimit: '',
      maxDelegationLevel: 1,
      canDelegate: false,
    });
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignForm.authority || !assignForm.effectiveFrom) {
      toast.error('Authority and Effective From are required');
      return;
    }
    if (assignForm.assigneeType === 'Role' && !assignForm.role) {
      toast.error('Select a role');
      return;
    }
    if (assignForm.assigneeType === 'Employee' && !assignForm.employee) {
      toast.error('Select an employee');
      return;
    }
    try {
      await authorityAssignmentAPI.create({
        authority: assignForm.authority,
        assigneeType: assignForm.assigneeType,
        role: assignForm.assigneeType === 'Role' ? assignForm.role : undefined,
        employee: assignForm.assigneeType === 'Employee' ? assignForm.employee : undefined,
        departmentHead: (assignForm.assigneeType === 'Department Head' || assignForm.assigneeType === 'Acting Head') ? assignForm.departmentHead : undefined,
        effectiveFrom: assignForm.effectiveFrom,
        expiryDate: assignForm.expiryDate || undefined,
        justificationNote: assignForm.justificationNote || '',
      });
      toast.success('Authority assigned');
      setShowAssignForm(false);
      setAssignForm({
        authority: '',
        assigneeType: 'Role',
        role: '',
        employee: '',
        departmentHead: '',
        effectiveFrom: new Date().toISOString().split('T')[0],
        expiryDate: '',
        justificationNote: '',
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    }
  };

  const handleAuthDelete = async (auth) => {
    if (!window.confirm(`Archive authority "${auth.name}"?`)) return;
    try {
      await authorityAPI.delete(auth._id);
      toast.success('Authority archived');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const handleAssignDelete = async (assn) => {
    if (!window.confirm('Revoke this authority assignment?')) return;
    try {
      await authorityAssignmentAPI.delete(assn._id);
      toast.success('Assignment revoked');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to revoke');
    }
  };

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
          <FaShieldAlt className="text-amber-600" />
          Authority Management
        </h1>
        <p className="text-gray-600 mt-1">
          Admin only — Define authorities and assign to roles/employees. Soft delete only.
        </p>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setActiveTab('authorities')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'authorities' ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
        >
          Authority Definitions
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'assignments' ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
        >
          <FaUserShield className="inline mr-1" />
          Assignments
        </button>
        <button
          onClick={() => setActiveTab('roles')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'roles' ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
        >
          Role Permissions
        </button>
        <button
          onClick={() => setActiveTab('overrides')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'overrides' ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
        >
          Employee Overrides
        </button>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'dashboard' ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
        >
          <FaChartPie className="inline mr-1" />
          Dashboard
        </button>
      </div>

      {activeTab === 'roles' ? (
        <RolePermissions />
      ) : activeTab === 'overrides' ? (
        <EmployeeOverrides />
      ) : activeTab === 'dashboard' ? (
        <ComplianceDashboard />
      ) : (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-600 to-amber-700 p-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-white font-medium">
              {activeTab === 'authorities' ? 'Authority Definitions' : 'Assignments'}
            </span>
            {activeTab === 'authorities' ? (
              <button
                onClick={() => { setEditingAuth(null); resetAuthForm(); setShowAuthForm(true); }}
                className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium"
              >
                <FaPlus /> Add Authority
              </button>
            ) : (
              <button
                onClick={() => { setAssignForm({ authority: '', assigneeType: 'Role', role: '', employee: '', departmentHead: '', effectiveFrom: new Date().toISOString().split('T')[0], expiryDate: '', justificationNote: '' }); setShowAssignForm(true); }}
                className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium"
              >
                <FaPlus /> Assign Authority
              </button>
            )}
          </div>

          {showAuthForm && (
            <div className="p-6 border-b border-gray-100 bg-amber-50">
              <h3 className="text-sm font-semibold text-amber-700 mb-4">{editingAuth ? 'Edit Authority' : 'New Authority'}</h3>
              <form onSubmit={handleAuthSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Authority Name *</label>
                  <input type="text" value={authForm.name} onChange={(e) => setAuthForm((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Code</label>
                  <input type="text" value={authForm.code} onChange={(e) => setAuthForm((p) => ({ ...p, code: e.target.value }))} placeholder="Auto-generated if empty" className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                  <select value={authForm.category} onChange={(e) => setAuthForm((p) => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">Select</option>
                    {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Applicable Scope</label>
                  <select value={authForm.applicableScope} onChange={(e) => setAuthForm((p) => ({ ...p, applicableScope: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {SCOPE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                  <select value={authForm.status} onChange={(e) => setAuthForm((p) => ({ ...p, status: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Linked Department</label>
                  <select value={authForm.linkedDepartment} onChange={(e) => setAuthForm((p) => ({ ...p, linkedDepartment: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">Select</option>
                    {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Linked Role</label>
                  <select value={authForm.linkedRole} onChange={(e) => setAuthForm((p) => ({ ...p, linkedRole: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">Select</option>
                    {roles.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Financial Approval Limit</label>
                  <input type="number" value={authForm.financialApprovalLimit} onChange={(e) => setAuthForm((p) => ({ ...p, financialApprovalLimit: e.target.value }))} placeholder="Optional" className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Max Delegation Level</label>
                  <input type="number" value={authForm.maxDelegationLevel} onChange={(e) => setAuthForm((p) => ({ ...p, maxDelegationLevel: Number(e.target.value) }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div className="flex items-center">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={authForm.canDelegate} onChange={(e) => setAuthForm((p) => ({ ...p, canDelegate: e.target.checked }))} />
                    <span className="text-sm">Can Delegate</span>
                  </label>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                  <textarea value={authForm.description} onChange={(e) => setAuthForm((p) => ({ ...p, description: e.target.value }))} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium"><FaSave /> Save</button>
                  <button type="button" onClick={() => { setShowAuthForm(false); setEditingAuth(null); }} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm">Cancel</button>
                </div>
              </form>
            </div>
          )}

          {showAssignForm && (
            <div className="p-6 border-b border-gray-100 bg-amber-50">
              <h3 className="text-sm font-semibold text-amber-700 mb-4">Assign Authority</h3>
              <form onSubmit={handleAssignSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Authority *</label>
                  <select value={assignForm.authority} onChange={(e) => setAssignForm((p) => ({ ...p, authority: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                    <option value="">Select</option>
                    {authorities.filter((a) => a.status === 'Active').map((a) => <option key={a._id} value={a._id}>{a.name} ({a.code})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Assign To *</label>
                  <select value={assignForm.assigneeType} onChange={(e) => setAssignForm((p) => ({ ...p, assigneeType: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {ASSIGNEE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                {assignForm.assigneeType === 'Role' && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Role *</label>
                    <select value={assignForm.role} onChange={(e) => setAssignForm((p) => ({ ...p, role: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                      <option value="">Select</option>
                      {roles.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
                    </select>
                  </div>
                )}
                {assignForm.assigneeType === 'Employee' && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Employee *</label>
                    <select value={assignForm.employee} onChange={(e) => setAssignForm((p) => ({ ...p, employee: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                      <option value="">Select</option>
                      {employees.map((e) => <option key={e._id} value={e._id}>{e.fullName} ({e.employeeCode})</option>)}
                    </select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Effective From *</label>
                    <input type="date" value={assignForm.effectiveFrom} onChange={(e) => setAssignForm((p) => ({ ...p, effectiveFrom: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Expiry Date</label>
                    <input type="date" value={assignForm.expiryDate} onChange={(e) => setAssignForm((p) => ({ ...p, expiryDate: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Justification Note</label>
                  <textarea value={assignForm.justificationNote} onChange={(e) => setAssignForm((p) => ({ ...p, justificationNote: e.target.value }))} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium"><FaSave /> Assign</button>
                  <button type="button" onClick={() => setShowAssignForm(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm">Cancel</button>
                </div>
              </form>
            </div>
          )}

          <div className="p-4 max-h-[60vh] overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12"><FaSpinner className="animate-spin text-2xl text-amber-600" /></div>
            ) : activeTab === 'authorities' ? (
              <div className="space-y-1">
                {authorities.filter((a) => !a.is_deleted).map((a) => (
                  <div key={a._id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 group">
                    <div>
                      <span className="font-medium text-gray-800">{a.name}</span>
                      {a.code && <span className="ml-2 text-xs text-gray-500">{a.code}</span>}
                      {a.category?.name && <span className="ml-2 px-2 py-0.5 bg-amber-100 text-xs rounded">{a.category.name}</span>}
                      <span className={`ml-2 px-2 py-0.5 rounded text-xs ${a.status === 'Active' ? 'bg-green-100' : 'bg-gray-100'}`}>{a.status}</span>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                      <button onClick={() => { setEditingAuth(a); setAuthForm({ name: a.name, code: a.code || '', category: a.category?._id || a.category || '', description: a.description || '', applicableScope: a.applicableScope || 'Department Level', status: a.status || 'Active', linkedDepartment: a.linkedDepartment?._id || a.linkedDepartment || '', linkedRole: a.linkedRole?._id || a.linkedRole || '', financialApprovalLimit: a.financialApprovalLimit || '', maxDelegationLevel: a.maxDelegationLevel || 1, canDelegate: a.canDelegate || false }); setShowAuthForm(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><FaEdit /></button>
                      <button onClick={() => handleAuthDelete(a)} className="p-2 text-red-600 hover:bg-red-50 rounded"><FaTrash /></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {assignments.filter((a) => !a.is_deleted).map((a) => (
                  <div key={a._id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 group">
                    <div>
                      <span className="font-medium">{a.authority?.name}</span>
                      <span className="ml-2 text-sm text-gray-500">→ {a.assigneeType}</span>
                      {a.role && <span className="ml-2">{a.role?.title}</span>}
                      {a.employee && <span className="ml-2">{a.employee?.fullName}</span>}
                      <span className="ml-2 text-xs text-gray-500">From {new Date(a.effectiveFrom).toLocaleDateString()}</span>
                    </div>
                    <button onClick={() => handleAssignDelete(a)} className="p-2 text-red-600 hover:bg-red-50 rounded opacity-0 group-hover:opacity-100"><FaTrash /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AuthorityManagement;
