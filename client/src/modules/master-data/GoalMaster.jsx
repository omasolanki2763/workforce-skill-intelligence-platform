import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { goalAPI, departmentAPI, roleAPI, employeeAPI } from '../../utils/api';
import {
  FaBullseye,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaSpinner,
  FaSearch,
} from 'react-icons/fa';

const GOAL_TYPES = ['Organizational', 'Departmental', 'Role-Based', 'Individual'];
const MEASUREMENT_TYPES = ['Project Count', 'Task Count', 'Percentage', 'Milestone Based'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const APPROVAL_STATUSES = ['Draft', 'Pending', 'Approved', 'Rejected'];
const MILESTONE_STATUSES = ['Not Started', 'In Progress', 'On Hold', 'Completed', 'Delayed'];
const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

const GoalMaster = () => {
  const [goals, setGoals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [financialYear, setFinancialYear] = useState(new Date().getFullYear().toString());
  const [quarter, setQuarter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState({
    title: '',
    goalType: 'Departmental',
    linkedDepartment: '',
    linkedRole: '',
    assignedTo: '',
    financialYear: new Date().getFullYear().toString(),
    quarter: 'Q1',
    description: '',
    measurementType: 'Milestone Based',
    baselineValue: 0,
    targetValue: 0,
    startDate: '',
    endDate: '',
    priorityLevel: 'Medium',
    milestones: [{ name: '', dueDate: '', weightage: 0, status: 'Not Started', currentProgress: 0 }],
    approvalStatus: 'Draft',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [goalRes, deptRes, roleRes, empRes] = await Promise.all([
        goalAPI.getAll({ financialYear: financialYear || undefined, quarter: quarter || undefined }),
        departmentAPI.getAll(),
        roleAPI.getAll(),
        employeeAPI.getAll(),
      ]);
      setGoals(goalRes.data?.data || []);
      setDepartments(deptRes.data?.data || []);
      setRoles(roleRes.data?.data || []);
      setEmployees(empRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [financialYear, quarter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title?.trim()) {
      toast.error('Goal title is required');
      return;
    }
    if (!form.financialYear || !form.quarter) {
      toast.error('Financial year and quarter are required');
      return;
    }
    try {
      const payload = {
        ...form,
        linkedDepartment: form.linkedDepartment || undefined,
        linkedRole: form.linkedRole || undefined,
        assignedTo: form.assignedTo || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        milestones: form.milestones.filter((m) => m.name && m.dueDate).map((m) => ({
          ...m,
          dueDate: m.dueDate,
          weightage: Number(m.weightage) || 0,
          currentProgress: Number(m.currentProgress) || 0,
        })),
      };
      if (editingGoal) {
        await goalAPI.update(editingGoal._id, payload);
        toast.success('Goal updated');
      } else {
        await goalAPI.create(payload);
        toast.success('Goal created');
      }
      setShowForm(false);
      setEditingGoal(null);
      resetForm();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    }
  };

  const resetForm = () => {
    setForm({
      title: '',
      goalType: 'Departmental',
      linkedDepartment: '',
      linkedRole: '',
      assignedTo: '',
      financialYear: new Date().getFullYear().toString(),
      quarter: 'Q1',
      description: '',
      measurementType: 'Milestone Based',
      baselineValue: 0,
      targetValue: 0,
      startDate: '',
      endDate: '',
      priorityLevel: 'Medium',
      milestones: [{ name: '', dueDate: '', weightage: 0, status: 'Not Started', currentProgress: 0 }],
      approvalStatus: 'Draft',
    });
  };

  const handleDelete = async (goal) => {
    if (!window.confirm(`Archive goal "${goal.title}"?`)) return;
    try {
      await goalAPI.delete(goal._id);
      toast.success('Goal archived');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const addMilestone = () => setForm((p) => ({ ...p, milestones: [...p.milestones, { name: '', dueDate: '', weightage: 0, status: 'Not Started', currentProgress: 0 }] }));
  const updateMilestone = (i, field, val) => setForm((p) => ({
    ...p,
    milestones: p.milestones.map((m, j) => (j === i ? { ...m, [field]: val } : m)),
  }));
  const removeMilestone = (i) => setForm((p) => ({ ...p, milestones: p.milestones.filter((_, j) => j !== i) }));

  const filtered = goals.filter((g) => !g.is_deleted);

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
          <FaBullseye className="text-primary-600" />
          Goal Setting Master
        </h1>
        <p className="text-gray-600 mt-1">Define measurable goals with milestones and approval workflow</p>
      </div>

      <div className="flex gap-4 mb-4">
        <div>
          <label className="block text-xs text-gray-600 mb-1">Financial Year</label>
          <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={String(y)}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Quarter</label>
          <select value={quarter} onChange={(e) => setQuarter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            <option value="">All</option>
            {QUARTERS.map((q) => <option key={q} value={q}>{q}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 p-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-white font-medium">Goals ({filtered.length})</span>
          <button
            onClick={() => { setEditingGoal(null); resetForm(); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-medium"
          >
            <FaPlus /> Add Goal
          </button>
        </div>

        {showForm && (
          <div className="p-6 border-b border-gray-100 bg-emerald-50 max-h-[75vh] overflow-y-auto">
            <h3 className="text-sm font-semibold text-emerald-700 mb-4">{editingGoal ? 'Edit Goal' : 'New Goal'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Goal Title *</label>
                  <input type="text" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Goal Type *</label>
                  <select value={form.goalType} onChange={(e) => setForm((p) => ({ ...p, goalType: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {GOAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Linked Department</label>
                  <select value={form.linkedDepartment} onChange={(e) => setForm((p) => ({ ...p, linkedDepartment: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">Select</option>
                    {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Linked Role</label>
                  <select value={form.linkedRole} onChange={(e) => setForm((p) => ({ ...p, linkedRole: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">Select</option>
                    {roles.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Assigned To</label>
                  <select value={form.assignedTo} onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">Select</option>
                    {employees.map((e) => <option key={e._id} value={e._id}>{e.fullName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Financial Year *</label>
                  <input type="text" value={form.financialYear} onChange={(e) => setForm((p) => ({ ...p, financialYear: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Quarter *</label>
                  <select value={form.quarter} onChange={(e) => setForm((p) => ({ ...p, quarter: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                    {QUARTERS.map((q) => <option key={q} value={q}>{q}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Measurement Type</label>
                  <select value={form.measurementType} onChange={(e) => setForm((p) => ({ ...p, measurementType: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {MEASUREMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Priority</label>
                  <select value={form.priorityLevel} onChange={(e) => setForm((p) => ({ ...p, priorityLevel: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Approval Status</label>
                  <select value={form.approvalStatus} onChange={(e) => setForm((p) => ({ ...p, approvalStatus: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                    {APPROVAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Baseline</label>
                  <input type="number" value={form.baselineValue} onChange={(e) => setForm((p) => ({ ...p, baselineValue: Number(e.target.value) }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Target</label>
                  <input type="number" value={form.targetValue} onChange={(e) => setForm((p) => ({ ...p, targetValue: Number(e.target.value) }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
                  <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
                  <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Milestones</label>
                {form.milestones.map((m, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 mb-2 items-end">
                    <input type="text" value={m.name} onChange={(e) => updateMilestone(i, 'name', e.target.value)} placeholder="Name" className="col-span-3 px-3 py-2 border rounded-lg text-sm" />
                    <input type="date" value={m.dueDate} onChange={(e) => updateMilestone(i, 'dueDate', e.target.value)} placeholder="Due" className="col-span-2 px-3 py-2 border rounded-lg text-sm" />
                    <input type="number" value={m.weightage} onChange={(e) => updateMilestone(i, 'weightage', Number(e.target.value))} placeholder="%" className="col-span-1 px-3 py-2 border rounded-lg text-sm" />
                    <select value={m.status} onChange={(e) => updateMilestone(i, 'status', e.target.value)} className="col-span-2 px-3 py-2 border rounded-lg text-sm">
                      {MILESTONE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input type="number" value={m.currentProgress} onChange={(e) => updateMilestone(i, 'currentProgress', Number(e.target.value))} placeholder="Progress" className="col-span-1 px-3 py-2 border rounded-lg text-sm" />
                    <button type="button" onClick={() => removeMilestone(i)} className="col-span-1 text-red-600">×</button>
                  </div>
                ))}
                <button type="button" onClick={addMilestone} className="text-sm text-emerald-600">+ Add Milestone</button>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium"><FaSave /> Save</button>
                <button type="button" onClick={() => { setShowForm(false); setEditingGoal(null); }} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm">Cancel</button>
              </div>
            </form>
          </div>
        )}

        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12"><FaSpinner className="animate-spin text-2xl text-emerald-600" /></div>
          ) : (
            <div className="space-y-2">
              {filtered.map((g) => (
                <div key={g._id} className="p-4 border rounded-lg bg-gray-50 hover:bg-gray-100 group">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-medium text-gray-800">{g.title}</span>
                      <span className="ml-2 px-2 py-0.5 bg-gray-200 text-xs rounded">{g.goalType}</span>
                      <span className="ml-2 text-xs text-gray-500">{g.financialYear} {g.quarter}</span>
                      {g.linkedDepartment?.name && <span className="ml-2 text-xs">{g.linkedDepartment.name}</span>}
                      <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
                        g.approvalStatus === 'Approved' ? 'bg-green-100 text-green-800' :
                        g.approvalStatus === 'Rejected' ? 'bg-red-100 text-red-800' :
                        g.approvalStatus === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100'
                      }`}>{g.approvalStatus}</span>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                      <button onClick={() => { setEditingGoal(g); setForm({ title: g.title, goalType: g.goalType || 'Departmental', linkedDepartment: g.linkedDepartment?._id || g.linkedDepartment || '', linkedRole: g.linkedRole?._id || g.linkedRole || '', assignedTo: g.assignedTo?._id || g.assignedTo || '', financialYear: g.financialYear, quarter: g.quarter, description: g.description || '', measurementType: g.measurementType || 'Milestone Based', baselineValue: g.baselineValue || 0, targetValue: g.targetValue || 0, startDate: g.startDate ? g.startDate.split('T')[0] : '', endDate: g.endDate ? g.endDate.split('T')[0] : '', priorityLevel: g.priorityLevel || 'Medium', milestones: g.milestones?.length ? g.milestones.map((m) => ({ ...m, dueDate: m.dueDate ? (typeof m.dueDate === 'string' ? m.dueDate.split('T')[0] : m.dueDate) : '' })) : [{ name: '', dueDate: '', weightage: 0, status: 'Not Started', currentProgress: 0 }], approvalStatus: g.approvalStatus || 'Draft' }); setShowForm(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><FaEdit /></button>
                      <button onClick={() => handleDelete(g)} className="p-2 text-red-600 hover:bg-red-50 rounded"><FaTrash /></button>
                    </div>
                  </div>
                  {g.milestones?.length > 0 && (
                    <div className="mt-2 text-xs text-gray-500">
                      Milestones: {g.milestones.map((m) => m.name).filter(Boolean).join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GoalMaster;
