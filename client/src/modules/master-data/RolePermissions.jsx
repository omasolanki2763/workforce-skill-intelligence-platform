import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { accessAPI, roleAPI } from '../../utils/api';
import { FaSave, FaSpinner, FaKey } from 'react-icons/fa';

const MODULES = ['HR', 'Projects', 'Goals', 'Authority', 'Reports', 'Admin Panel', 'Audit Logs'];

const RolePermissions = () => {
    const [roles, setRoles] = useState([]);
    const [selectedRole, setSelectedRole] = useState('');
    const [selectedModule, setSelectedModule] = useState(MODULES[0]);
    const [loading, setLoading] = useState(false);
    const [permissions, setPermissions] = useState({
        read: false,
        create: false,
        edit: false,
        delete: false,
        approve: false,
        reject: false,
        adminControl: false
    });
    const [advancedControls, setAdvancedControls] = useState({
        financialApprovalLimit: 0,
        goalApprovalAuthority: false,
        departmentDataRestriction: 'Only Own Dept',
        visibilityControl: 'Self'
    });

    useEffect(() => {
        fetchRoles();
    }, []);

    const fetchRoles = async () => {
        try {
            const { data } = await roleAPI.getAll();
            setRoles(data?.data || []);
            if (data?.data?.length > 0) setSelectedRole(data.data[0]._id);
        } catch (err) {
            toast.error('Failed to load roles');
        }
    };

    useEffect(() => {
        if (selectedRole) fetchPermissions();
    }, [selectedRole, selectedModule]);

    const fetchPermissions = async () => {
        setLoading(true);
        try {
            const { data } = await accessAPI.getRolePermissions(selectedRole);
            const modPerms = data?.data?.find(p => p.module === selectedModule);
            if (modPerms) {
                setPermissions(modPerms.permissions || {
                    read: false, create: false, edit: false, delete: false, approve: false, reject: false, adminControl: false
                });
                setAdvancedControls(modPerms.advancedControls || {
                    financialApprovalLimit: 0, goalApprovalAuthority: false, departmentDataRestriction: 'Only Own Dept', visibilityControl: 'Self'
                });
            } else {
                setPermissions({ read: false, create: false, edit: false, delete: false, approve: false, reject: false, adminControl: false });
                setAdvancedControls({ financialApprovalLimit: 0, goalApprovalAuthority: false, departmentDataRestriction: 'Only Own Dept', visibilityControl: 'Self' });
            }
        } catch (err) {
            toast.error('Failed to load permissions');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            await accessAPI.updateRolePermissions(selectedRole, {
                module: selectedModule,
                permissions,
                advancedControls
            });
            toast.success('Permissions updated successfully');
            fetchPermissions();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save permissions');
        }
    };

    const togglePermission = (key) => setPermissions(p => ({ ...p, [key]: !p[key] }));

    return (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
            <div className="mb-6 flex flex-wrap gap-4 items-center">
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Select Role</label>
                    <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="px-3 py-2 border rounded-lg text-sm min-w-[200px]">
                        {roles.map(r => <option key={r._id} value={r._id}>{r.title}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Select Module</label>
                    <select value={selectedModule} onChange={(e) => setSelectedModule(e.target.value)} className="px-3 py-2 border rounded-lg text-sm min-w-[200px]">
                        {MODULES.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-12"><FaSpinner className="animate-spin text-2xl text-amber-600" /></div>
            ) : (
                <div className="space-y-6">
                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                        <h3 className="text-sm font-semibold flex items-center gap-2 mb-4 text-amber-800">
                            <FaKey /> Basic Permissions
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {Object.keys(permissions).map(key => (
                                <label key={key} className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={permissions[key]} onChange={() => togglePermission(key)} className="rounded text-amber-600 focus:ring-amber-500" />
                                    <span className="text-sm text-gray-700 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                        <h3 className="text-sm font-semibold text-gray-800 mb-4">Advanced Controls</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Financial Approval Limit</label>
                                <input type="number" value={advancedControls.financialApprovalLimit} onChange={(e) => setAdvancedControls(p => ({ ...p, financialApprovalLimit: Number(e.target.value) }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
                            </div>
                            <div className="flex items-center pt-5">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={advancedControls.goalApprovalAuthority} onChange={(e) => setAdvancedControls(p => ({ ...p, goalApprovalAuthority: e.target.checked }))} className="rounded text-amber-600 focus:ring-amber-500" />
                                    <span className="text-sm text-gray-700">Goal Approval Authority</span>
                                </label>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Department Data Restriction</label>
                                <select value={advancedControls.departmentDataRestriction} onChange={(e) => setAdvancedControls(p => ({ ...p, departmentDataRestriction: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                                    <option value="Only Own Dept">Only Own Dept</option>
                                    <option value="Cross Dept">Cross Dept</option>
                                    <option value="Global">Global</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Visibility Control</label>
                                <select value={advancedControls.visibilityControl} onChange={(e) => setAdvancedControls(p => ({ ...p, visibilityControl: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm">
                                    <option value="Self">Self</option>
                                    <option value="Team">Team</option>
                                    <option value="Department">Department</option>
                                    <option value="Organization">Organization</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition">
                            <FaSave /> Save Settings for {selectedModule}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RolePermissions;
