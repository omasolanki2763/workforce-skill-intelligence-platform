import React, { useState, useEffect } from 'react';
import { accessAPI } from '../../utils/api';
import { FaChartPie, FaExclamationTriangle, FaSpinner, FaUsers, FaUserShield } from 'react-icons/fa';

const ComplianceDashboard = () => {
    const [data, setData] = useState(null);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [dashRes, logsRes] = await Promise.all([
                accessAPI.getDashboard(),
                accessAPI.getAuditLogs()
            ]);
            setData(dashRes.data?.data);
            setLogs(logsRes.data?.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="flex justify-center p-12"><FaSpinner className="animate-spin text-3xl text-indigo-600" /></div>;
    }

    return (
        <div className="space-y-6">
            {/* Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
                    <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl"><FaUsers className="text-xl" /></div>
                    <div>
                        <p className="text-sm text-gray-500 font-medium">Total Delegations</p>
                        <p className="text-2xl font-bold text-gray-800">{data?.totalDelegations || 0}</p>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
                    <div className="p-3 bg-red-100 text-red-600 rounded-xl"><FaExclamationTriangle className="text-xl" /></div>
                    <div>
                        <p className="text-sm text-gray-500 font-medium">Suspended</p>
                        <p className="text-2xl font-bold text-gray-800">{data?.suspendedDelegations || 0}</p>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
                    <div className="p-3 bg-teal-100 text-teal-600 rounded-xl"><FaUserShield className="text-xl" /></div>
                    <div>
                        <p className="text-sm text-gray-500 font-medium">Active Overrides</p>
                        <p className="text-2xl font-bold text-gray-800">{data?.activeOverrides || 0}</p>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
                    <div className="p-3 bg-amber-100 text-amber-600 rounded-xl"><FaChartPie className="text-xl" /></div>
                    <div>
                        <p className="text-sm text-gray-500 font-medium">Expiring Soon (7d)</p>
                        <p className="text-2xl font-bold text-gray-800">{data?.expiringOverrides || 0}</p>
                    </div>
                </div>
            </div>

            {/* Audit Logs */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden text-sm">
                <div className="p-4 border-b border-gray-100 bg-gray-50">
                    <h3 className="font-semibold text-gray-800">Recent Access Audit Logs</h3>
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                    <table className="w-full text-left">
                        <thead className="bg-white sticky top-0 border-b border-gray-100">
                            <tr>
                                <th className="px-4 py-3 text-gray-500 font-medium whitespace-nowrap">Timestamp</th>
                                <th className="px-4 py-3 text-gray-500 font-medium whitespace-nowrap">Admin/User ID</th>
                                <th className="px-4 py-3 text-gray-500 font-medium whitespace-nowrap">Action Type</th>
                                <th className="px-4 py-3 text-gray-500 font-medium whitespace-nowrap">Entity ID</th>
                                <th className="px-4 py-3 text-gray-500 font-medium whitespace-nowrap">IP Address</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {logs.map(log => (
                                <tr key={log._id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 text-gray-600">{new Date(log.timestamp).toLocaleString()}</td>
                                    <td className="px-4 py-3 text-indigo-600 font-mono text-xs">{log.userId}</td>
                                    <td className="px-4 py-3"><span className="px-2 py-1 bg-gray-100 rounded text-xs text-gray-700">{log.actionType}</span></td>
                                    <td className="px-4 py-3 text-gray-500 font-mono text-xs truncate max-w-[150px]">{log.entityId}</td>
                                    <td className="px-4 py-3 text-gray-400 text-xs">{log.ipAddress}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {logs.length === 0 && <div className="p-8 text-center text-gray-500">No recent audit logs found.</div>}
                </div>
            </div>
        </div>
    );
};

export default ComplianceDashboard;
