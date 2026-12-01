import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { employeeAPI, departmentAPI, roleAPI } from '../../utils/api';
import {
  FaUserTie,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaSpinner,
  FaSearch,
} from 'react-icons/fa';

const EmployeeMaster = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    department: '',
    role: '',
    status: 'Active',
    joiningDate: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [empRes, deptRes, roleRes] = await Promise.all([
        employeeAPI.getAll(),
        departmentAPI.getAll(),
        roleAPI.getAll(),
      ]);
      setEmployees(empRes.data?.data || []);
      setDepartments(deptRes.data?.data || []);
      setRoles(roleRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName?.trim()) {
      toast.error('Full name is required');
      return;
    }
    try {
      const payload = { ...form, department: form.department || undefined, role: form.role || undefined, joiningDate: form.joiningDate || undefined };
      if (editingEmp) {
        await employeeAPI.update(editingEmp._id, payload);
        toast.success('Employee updated');
      } else {
        await employeeAPI.create(payload);
        toast.success('Employee created');
      }
      setShowForm(false);
      setEditingEmp(null);
      setForm({ fullName: '', email: '', mobile: '', department: '', role: '', status: 'Active', joiningDate: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Archive employee "${emp.fullName}"?`)) return;
    try {
      await employeeAPI.delete(emp._id);
      toast.success('Employee archived');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const filtered = employees.filter(
    (e) =>
      !e.is_deleted &&
      (e.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.employeeCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.email?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
          <FaUserTie className="text-primary-600" />
          Employee Master
        </h1>
        <p className="text-gray-600 mt-1">Manage employees and link to departments and roles</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-white/70 text-sm" />
            <input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/60 text-sm"
            />
          </div>
          <button
            onClick={() => { setEditingEmp(null); setForm({ fullName: '', email: '', mobile: '', department: '', role: '', status: 'Active', joiningDate: '' }); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium"
          >
            <FaPlus /> Add Employee
          </button>
        </div>

        {showForm && (
          <div className="p-6 border-b border-gray-100 bg-indigo-50">
            <h3 className="text-sm font-semibold text-indigo-700 mb-4">{editingEmp ? 'Edit Employee' : 'New Employee'}</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
                <input type="text" value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Mobile</label>
                <input type="text" value={form.mobile} onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Department</label>
                <select value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                  <option value="">Select</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                  <option value="">Select</option>
                  {roles.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Joining Date</label>
                <input type="date" value={form.joiningDate} onChange={(e) => setForm((p) => ({ ...p, joiningDate: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div className="md:col-span-2 flex gap-2">
                <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium"><FaSave /> Save</button>
                <button type="button" onClick={() => { setShowForm(false); setEditingEmp(null); }} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm">Cancel</button>
              </div>
            </form>
          </div>
        )}

        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12"><FaSpinner className="animate-spin text-2xl text-indigo-600" /></div>
          ) : (
            <div className="space-y-1">
              {filtered.map((e) => (
                <div key={e._id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 group">
                  <div>
                    <span className="font-medium text-gray-800">{e.fullName}</span>
                    {e.employeeCode && <span className="ml-2 text-xs text-gray-500">{e.employeeCode}</span>}
                    {e.department?.name && <span className="ml-2 px-2 py-0.5 bg-indigo-100 text-xs rounded">{e.department.name}</span>}
                    {e.role?.title && <span className="ml-2 text-xs text-gray-500">{e.role.title}</span>}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                    <button onClick={() => { setEditingEmp(e); setForm({ fullName: e.fullName, email: e.email || '', mobile: e.mobile || '', department: e.department?._id || e.department || '', role: e.role?._id || e.role || '', status: e.status || 'Active', joiningDate: e.joiningDate ? new Date(e.joiningDate).toISOString().split('T')[0] : '' }); setShowForm(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><FaEdit /></button>
                    <button onClick={() => handleDelete(e)} className="p-2 text-red-600 hover:bg-red-50 rounded"><FaTrash /></button>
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

export default EmployeeMaster;
