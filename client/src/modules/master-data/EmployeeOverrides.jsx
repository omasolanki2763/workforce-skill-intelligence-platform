import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { accessAPI, employeeAPI, departmentAPI, roleAPI } from '../../utils/api';
import { FaUserShield, FaPlus, FaTrash, FaSpinner } from 'react-icons/fa';

const MODULES = ['HR', 'Projects', 'Goals', 'Authority', 'Reports', 'Admin Panel', 'Audit Logs'];

const EmployeeOverrides = () => {
    const [overrides, setOverrides] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [roles, setRoles] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    const [form, setForm] = useState({
        employee: '',
        role: '',
        department: '',
        module: 'HR',
        overrideType: 'Grant Additional',
        justificationNote: '',
        effectiveFrom: new Date().toISOString().split('T')[0],
        expiryDate: '',
        overriddenPermissions: { read: false, create: false, edit: false, delete: false, approve: false, reject: false, adminControl: false }
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [overRes, empRes, rolRes, depRes] = await Promise.all([
                accessAPI.getOverrides(),
                employeeAPI.getAll(),
                roleAPI.getAll(),
                departmentAPI.getAll()
            ]);
            setOverrides(overRes.data?.data || []);
            setEmployees(empRes.data?.data || []);
            setRoles(rolRes.data?.data || []);
            setDepartments(depRes.data?.data || []);
        } catch (err) {
            toast.error('Failed to load overrides data');
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            if (!form.employee || !form.role || !form.justificationNote || !form.expiryDate) {
                toast.error('Employee, Role, Justification, and Expiry Date are required');
                return;
            }
            await accessAPI.createOverride(form);
            toast.success('Override applied successfully');
            setShowForm(false);
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to apply override');
        }
    };

    const handleDelete = async (ov) => {
        if (!window.confirm('Revoke this override?')) return;
        try {
            await accessAPI.deleteOverride(ov._id);
            toast.success('Override revoked');
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to revoke override');
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-r from-teal-600 to-teal-700 p-4 flex justify-between items-center">
                <span className="text-white font-medium flex items-center gap-2">
                    <FaUserShield /> Employee Permission Overrides
                </span>
                <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded text-sm font-medium">
                    <FaPlus /> New Override
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleCreate} className="p-6 border-b border-gray-100 bg-teal-50/30">
                    <h3 className="text-sm font-bold text-teal-800 mb-4">Configure Specific Overrides</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Employee *</label>
                            <select value={form.employee} onChange={(e) => setForm(p => ({ ...p, employee: e.target.value }))} className="w-full px-3 py-2 border rounded text-sm" required>
                                <option value="">Select Employee</option>
                                {employees.map(e => <option key={e._id} value={e._id}>{e.fullName}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Parent Role *</label>
                            <select value={form.role} onChange={(e) => setForm(p => ({ ...p, role: e.target.value }))} className="w-full px-3 py-2 border rounded text-sm" required>
                                <option value="">Select Base Role</option>
                                {roles.map(r => <option key={r._id} value={r._id}>{r.title}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Module *</label>
                            <select value={form.module} onChange={(e) => setForm(p => ({ ...p, module: e.target.value }))} className="w-full px-3 py-2 border rounded text-sm">
                                {MODULES.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Override Type *</label>
                            <select value={form.overrideType} onChange={(e) => setForm(p => ({ ...p, overrideType: e.target.value }))} className="w-full px-3 py-2 border rounded text-sm">
                                <option value="Grant Additional">Grant Additional</option>
                                <option value="Restrict Existing">Restrict Existing</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Effective From *</label>
                            <input type="date" value={form.effectiveFrom} onChange={(e) => setForm(p => ({ ...p, effectiveFrom: e.target.value }))} className="w-full px-3 py-2 border rounded text-sm" required />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Expiry Date *</label>
                            <input type="date" value={form.expiryDate} onChange={(e) => setForm(p => ({ ...p, expiryDate: e.target.value }))} className="w-full px-3 py-2 border rounded text-sm" required />
                        </div>
                    </div>
                    <div className="mb-4">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Select Overridden Permissions</label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-white p-3 rounded border">
                            {Object.keys(form.overriddenPermissions).map(key => (
                                <label key={key} className="flex flex-row items-center gap-2">
                                    <input type="checkbox" checked={form.overriddenPermissions[key]} onChange={(e) => setForm(p => ({ ...p, overriddenPermissions: { ...p.overriddenPermissions, [key]: e.target.checked } }))} className="text-teal-600 focus:ring-teal-500 rounded" />
                                    <span className="text-sm capitalize">{key}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="mb-4">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Justification Note *</label>
                        <textarea value={form.justificationNote} onChange={(e) => setForm(p => ({ ...p, justificationNote: e.target.value }))} rows={2} className="w-full px-3 py-2 border rounded text-sm" required placeholder="Reason for this override..." />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="submit" className="px-4 py-2 bg-teal-600 text-white rounded text-sm font-medium">Apply Override</button>
                        <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm">Cancel</button>
                    </div>
                </form>
            )}

            <div className="p-4 max-h-[60vh] overflow-y-auto">
                {loading ? (
                    <div className="flex justify-center p-8"><FaSpinner className="animate-spin text-2xl text-teal-600" /></div>
                ) : overrides.length === 0 ? (
                    <p className="text-gray-500 text-center text-sm p-4">No active overrides found.</p>
                ) : (
                    <div className="space-y-2">
                        {overrides.map(ov => (
                            <div key={ov._id} className="flex items-center justify-between p-4 rounded-lg bg-gray-50 border border-gray-100 group">
                                <div>
                                    <h4 className="font-semibold text-gray-800">{ov.employee?.fullName} <span className="text-xs font-normal text-gray-500 ml-2">({ov.role?.title})</span></h4>
                                    <div className="text-sm text-gray-600 mt-1">
                                        <span className={`px-2 py-0.5 rounded text-xs mr-2 ${ov.overrideType === 'Grant Additional' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{ov.overrideType}</span>
                                        <span className="font-medium mr-2">Module: {ov.module}</span>
                                        <span className="text-xs text-gray-500">Expires: {new Date(ov.expiryDate).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1 italic">Note: {ov.justificationNote}</p>
                                </div>
                                <button onClick={() => handleDelete(ov)} className="p-2 text-red-600 hover:bg-red-100 rounded opacity-0 group-hover:opacity-100 transition-opacity" title="Revoke Override"><FaTrash /></button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default EmployeeOverrides;
