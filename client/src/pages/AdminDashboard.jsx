import { useState, useEffect, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import api from '../api/axios';
import { 
    FaEdit, FaTrash, FaPlus, FaSignOutAlt, FaEye, FaEyeSlash, 
    FaTimes, FaCloudUploadAlt, FaFileExcel, FaChartBar, FaCalendarCheck, 
    FaLayerGroup, FaHistory, FaDownload, FaUserPlus, FaUserShield 
} from 'react-icons/fa';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
    ResponsiveContainer, AreaChart, Area 
} from 'recharts';

const AdminDashboard = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    
    // --- STATE MANAGEMENT ---
    
    // Data State
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedGraphYear, setSelectedGraphYear] = useState(new Date().getFullYear());

    // Upload/Edit Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState(null);
    const [formData, setFormData] = useState({ title: '', startDate: '', endDate: '', file: null });

    // Audit Log State
    const [isLogOpen, setIsLogOpen] = useState(false);
    const [logs, setLogs] = useState([]);

    // Create Admin Modal State
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [newAdminData, setNewAdminData] = useState({ username: '', password: '' });

    // --- INITIALIZATION ---
    useEffect(() => {
        if (!user) navigate('/login');
        else fetchReports();
    }, [user, navigate]);

    // --- API CALLS ---

    const fetchReports = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await api.get('/api/reports/admin', config);
            setReports(data);
        } catch (error) { console.error(error); }
    };

    const fetchLogs = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await api.get('/api/logs', config);
            setLogs(data);
            setIsLogOpen(true);
        } catch (error) {
            alert("Failed to fetch logs: " + (error.response?.data?.message || "Access Denied"));
        }
    };

    // --- ANALYTICS LOGIC (Memoized) ---
    const analytics = useMemo(() => {
        if (!reports.length) return { total: 0, yearly: [], monthly: [], activeYear: "N/A", availableYears: [] };

        // 1. Unique Years for Dropdown
        const uniqueYears = [...new Set(reports.map(r => new Date(r.startDate).getFullYear()))].sort((a,b) => b-a);

        // 2. Yearly Growth (Bar Chart) - All Data
        const yearsCount = {};
        reports.forEach(r => {
            const y = new Date(r.startDate).getFullYear();
            yearsCount[y] = (yearsCount[y] || 0) + 1;
        });
        const yearlyData = Object.keys(yearsCount).map(y => ({ name: y, count: yearsCount[y] })).sort((a, b) => a.name - b.name);

        // 3. Monthly Distribution (Area Chart) - Filtered by Dropdown Year
        const months = new Array(12).fill(0);
        reports.forEach(r => {
            const date = new Date(r.startDate);
            if (date.getFullYear() === parseInt(selectedGraphYear)) {
                months[date.getMonth()]++;
            }
        });
        const monthlyData = months.map((count, index) => ({
            name: format(new Date().setMonth(index), 'MMM'),
            count
        }));

        return {
            total: reports.length,
            yearly: yearlyData,
            monthly: monthlyData,
            activeYear: Object.keys(yearsCount).reduce((a, b) => yearsCount[a] > yearsCount[b] ? a : b, "N/A"),
            availableYears: uniqueYears
        };
    }, [reports, selectedGraphYear]);

    // --- HANDLERS ---

    // 1. Reports Excel Export
    const handleExportExcel = () => {
        const excelData = reports.map(report => ({
            "Title": report.title,
            "Start Date": format(new Date(report.startDate), 'yyyy-MM-dd'),
            "End Date": format(new Date(report.endDate), 'yyyy-MM-dd'),
            "Status": report.isPublished ? "Published" : "Hidden",
            "File Name": report.originalName || report.filename,
            "File Link": report.fileUrl
        }));
        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Reports");
        XLSX.writeFile(workbook, `Reports_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    };

    // 2. Logs Excel Export
    const handleExportLogs = () => {
        const excelData = logs.map(log => ({
            "Time": format(new Date(log.createdAt), 'yyyy-MM-dd HH:mm:ss'),
            "Admin User": log.adminName,
            "Action": log.action,
            "Target Report": log.targetTitle,
            "Details": log.details
        }));
        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Audit Logs");
        worksheet["!cols"] = [ {wch: 20}, {wch: 15}, {wch: 15}, {wch: 30}, {wch: 50} ];
        XLSX.writeFile(workbook, `System_Audit_Logs_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    };

    // 3. Create Admin
    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            await api.post('/api/auth/register', newAdminData, config);
            alert(`Admin '${newAdminData.username}' created!`);
            setIsUserModalOpen(false);
            setNewAdminData({ username: '', password: '' });
        } catch (error) {
            alert(error.response?.data?.message || "Failed to create admin");
        }
    };

    // 4. Report CRUD
    const openCreateModal = () => { setIsEditing(false); setFormData({ title: '', startDate: '', endDate: '', file: null }); setIsModalOpen(true); };
    const openEditModal = (r) => { setIsEditing(true); setEditId(r._id); setFormData({ title: r.title, startDate: r.startDate.split('T')[0], endDate: r.endDate.split('T')[0], file: null }); setIsModalOpen(true); };
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const config = { headers: { Authorization: `Bearer ${user.token}`, 'Content-Type': 'multipart/form-data' } };
        const form = new FormData();
        form.append('title', formData.title); form.append('startDate', formData.startDate); form.append('endDate', formData.endDate);
        if (formData.file) form.append('file', formData.file);

        try {
            if (isEditing) await api.put(`/api/reports/${editId}`, form, config);
            else await api.post('/api/reports', form, config);
            setIsModalOpen(false);
            fetchReports();
        } catch (err) { alert('Operation Failed'); } 
        finally { setLoading(false); }
    };

    const handleDelete = async (id) => {
        if(window.confirm("Delete permanently? This action will be logged.")) {
            await api.delete(`/api/reports/${id}`, { headers: { Authorization: `Bearer ${user.token}` } });
            fetchReports();
        }
    };

    const handleTogglePublish = async (r) => {
        await api.put(`/api/reports/${r._id}`, { isPublished: !r.isPublished }, { headers: { Authorization: `Bearer ${user.token}` } });
        fetchReports();
    };

    // Helper: Tooltip
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-gray-800 text-white p-2 rounded shadow-lg text-xs">
                    <p className="font-bold">{label}</p>
                    <p>{payload[0].value} Reports</p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
            
            {/* --- NAVBAR --- */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center shadow-sm sticky top-0 z-20 gap-4">
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Admin Console</h1>
                    {user?.role === 'superadmin' && (
                        <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-0.5 rounded border border-purple-200 uppercase tracking-wider">Super Admin</span>
                    )}
                </div>
                
                <div className="flex gap-3 items-center flex-wrap justify-center">
                    {/* SUPER ADMIN ACTIONS */}
                    {user?.role === 'superadmin' && (
                        <>
                            <button onClick={() => setIsUserModalOpen(true)} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg shadow transition text-sm font-semibold">
                                <FaUserPlus /> Add Admin
                            </button>
                            <button onClick={fetchLogs} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-900 text-white px-4 py-2 rounded-lg shadow transition text-sm font-semibold">
                                <FaHistory /> Logs
                            </button>
                        </>
                    )}
                    
                    {/* COMMON ACTIONS */}
                    <button onClick={handleExportExcel} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg shadow transition text-sm font-semibold">
                        <FaFileExcel /> Export Excel
                    </button>
                    <button onClick={openCreateModal} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg shadow transition text-sm font-semibold">
                        <FaPlus /> Upload New
                    </button>
                    <button onClick={() => { logout(); navigate('/login'); }} className="text-gray-400 hover:text-red-500 p-2 ml-2 border-l pl-4">
                        <FaSignOutAlt size={18} />
                    </button>
                </div>
            </div>

            {/* --- MAIN DASHBOARD CONTENT --- */}
            <div className="max-w-7xl mx-auto px-6 py-8">
                
                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                        <div className="p-4 rounded-xl bg-blue-50 text-blue-600"><FaLayerGroup size={24}/></div>
                        <div><p className="text-gray-500 text-sm font-medium">Total Reports</p><h3 className="text-3xl font-bold text-gray-800">{analytics.total}</h3></div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                        <div className="p-4 rounded-xl bg-purple-50 text-purple-600"><FaCalendarCheck size={24}/></div>
                        <div><p className="text-gray-500 text-sm font-medium">Top Year</p><h3 className="text-3xl font-bold text-gray-800">{analytics.activeYear}</h3></div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                        <div className="p-4 rounded-xl bg-emerald-50 text-emerald-600"><FaChartBar size={24}/></div>
                        <div><p className="text-gray-500 text-sm font-medium">System Status</p><h3 className="text-lg font-bold text-emerald-600">Online</h3></div>
                    </div>
                </div>

                {/* Graphs */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
                    {/* Bar Chart */}
                    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 h-80">
                        <h3 className="text-gray-700 font-bold mb-4 flex items-center gap-2"><FaChartBar className="text-indigo-500"/> Total Uploads by Year</h3>
                        <ResponsiveContainer width="100%" height="90%">
                            <BarChart data={analytics.yearly}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:'#6b7280', fontSize: 12}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill:'#6b7280', fontSize: 12}} />
                                <RechartsTooltip content={<CustomTooltip />} cursor={{fill: '#f3f4f6'}} />
                                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    
                    {/* Area Chart with Year Selector */}
                    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 h-80 relative">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-gray-700 font-bold flex items-center gap-2"><FaCalendarCheck className="text-purple-500"/> Monthly Distribution</h3>
                            <select 
                                value={selectedGraphYear} 
                                onChange={(e) => setSelectedGraphYear(e.target.value)} 
                                className="bg-gray-50 border border-gray-300 text-gray-700 text-xs rounded-lg p-1.5 font-bold outline-none"
                            >
                                {analytics.availableYears.map(y => (<option key={y} value={y}>{y}</option>))}
                                {analytics.availableYears.length === 0 && <option value={new Date().getFullYear()}>{new Date().getFullYear()}</option>}
                            </select>
                        </div>
                        <ResponsiveContainer width="100%" height="85%">
                            <AreaChart data={analytics.monthly}>
                                <defs>
                                    <linearGradient id="colorMonth" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:'#6b7280', fontSize: 12}} />
                                <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{fill:'#6b7280', fontSize: 12}} />
                                <RechartsTooltip content={<CustomTooltip />} />
                                <Area type="monotone" dataKey="count" stroke="#a855f7" fillOpacity={1} fill="url(#colorMonth)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Reports Table */}
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
                    <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                        <h2 className="text-lg font-bold text-gray-700">Report Management</h2>
                    </div>
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-200">
                                <th className="px-6 py-4 font-semibold">Title</th>
                                <th className="px-6 py-4 font-semibold">Date Range</th>
                                <th className="px-6 py-4 font-semibold text-center">Status</th>
                                <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm">
                            {reports.map((r) => (
                                <tr key={r._id} className="hover:bg-gray-50 transition">
                                    <td className="px-6 py-4 font-medium text-gray-800">{r.title}</td>
                                    <td className="px-6 py-4 text-gray-500">
                                        {format(new Date(r.startDate), 'MMM dd, yyyy')} - {format(new Date(r.endDate), 'MMM dd, yyyy')}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <button onClick={() => handleTogglePublish(r)} className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 transition ${r.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
                                            {r.isPublished ? <FaEye /> : <FaEyeSlash />} {r.isPublished ? 'Live' : 'Hidden'}
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 text-right space-x-3">
                                        <button onClick={() => openEditModal(r)} className="text-indigo-500 hover:text-indigo-700"><FaEdit size={16} /></button>
                                        <button onClick={() => handleDelete(r._id)} className="text-red-400 hover:text-red-600"><FaTrash size={16} /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {reports.length === 0 && <div className="p-8 text-center text-gray-400">No reports available.</div>}
                </div>
            </div>

            {/* --- MODALS --- */}

            {/* 1. UPLOAD/EDIT MODAL */}
            <AnimatePresence>
                {isModalOpen && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setIsModalOpen(false)} />
                        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none p-4">
                            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden pointer-events-auto">
                                <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                                    <h3 className="text-lg font-bold text-gray-800">{isEditing ? 'Edit Report' : 'New Upload'}</h3>
                                    <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><FaTimes /></button>
                                </div>
                                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                                    <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Title</label><input type="text" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 outline-none" /></div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Start</label><input type="date" required value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500" /></div>
                                        <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">End</label><input type="date" required value={formData.endDate} onChange={e => setFormData({...formData, endDate: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500" /></div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">File</label>
                                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:bg-gray-50 cursor-pointer relative">
                                            <input type="file" accept=".pdf,.doc,.docx" onChange={e => setFormData({...formData, file: e.target.files[0]})} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" required={!isEditing} />
                                            <div className="text-gray-500 flex flex-col items-center gap-1">
                                                <FaCloudUploadAlt size={24} className="text-indigo-400" />
                                                <span className="text-xs font-medium">{formData.file ? formData.file.name : "Select File"}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 transition">{loading ? 'Processing...' : 'Save Report'}</button>
                                </form>
                            </motion.div>
                        </div>
                    </>
                )}
            </AnimatePresence>

            {/* 2. CREATE ADMIN MODAL (Super Admin Only) */}
            <AnimatePresence>
                {isUserModalOpen && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setIsUserModalOpen(false)} />
                        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none p-4">
                            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden pointer-events-auto">
                                <div className="px-6 py-4 bg-purple-600 text-white border-b border-purple-500 flex justify-between items-center">
                                    <h3 className="text-lg font-bold flex items-center gap-2"><FaUserShield /> Add New Admin</h3>
                                    <button onClick={() => setIsUserModalOpen(false)} className="text-purple-200 hover:text-white"><FaTimes /></button>
                                </div>
                                <form onSubmit={handleCreateAdmin} className="p-6 space-y-4">
                                    <div className="bg-purple-50 p-3 rounded-lg text-xs text-purple-700 mb-4">
                                        This user will be able to manage files but cannot view logs.
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Username</label>
                                        <input type="text" required value={newAdminData.username} onChange={e => setNewAdminData({...newAdminData, username: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-purple-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Password</label>
                                        <input type="password" required value={newAdminData.password} onChange={e => setNewAdminData({...newAdminData, password: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-purple-500 outline-none" />
                                    </div>
                                    <button type="submit" className="w-full bg-purple-600 text-white font-bold py-3 rounded-lg hover:bg-purple-700 transition">Create Admin</button>
                                </form>
                            </motion.div>
                        </div>
                    </>
                )}
            </AnimatePresence>

            {/* 3. AUDIT LOG MODAL (Super Admin Only) */}
            <AnimatePresence>
                {isLogOpen && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setIsLogOpen(false)} />
                        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none p-4">
                            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white w-full max-w-4xl h-[80vh] rounded-2xl shadow-2xl overflow-hidden pointer-events-auto flex flex-col">
                                <div className="px-6 py-4 bg-gray-800 text-white flex justify-between items-center shrink-0">
                                    <h3 className="text-lg font-bold flex items-center gap-2"><FaHistory /> System Audit Logs</h3>
                                    <div className="flex gap-3 items-center">
                                        <button onClick={handleExportLogs} className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1.5 rounded transition font-bold">
                                            <FaDownload /> Download Report
                                        </button>
                                        <button onClick={() => setIsLogOpen(false)} className="text-gray-400 hover:text-white"><FaTimes size={20}/></button>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="bg-gray-100 text-gray-500 text-xs uppercase sticky top-0 z-10">
                                            <tr>
                                                <th className="px-6 py-3 border-b">Time</th>
                                                <th className="px-6 py-3 border-b">Admin</th>
                                                <th className="px-6 py-3 border-b">Action</th>
                                                <th className="px-6 py-3 border-b">Target</th>
                                                <th className="px-6 py-3 border-b">Details</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 text-sm">
                                            {logs.map((l) => (
                                                <tr key={l._id} className="hover:bg-gray-50">
                                                    <td className="px-6 py-3 text-gray-500 font-mono text-xs whitespace-nowrap">
                                                        {format(new Date(l.createdAt), 'MMM dd, HH:mm')}
                                                    </td>
                                                    <td className="px-6 py-3 font-bold text-gray-700">{l.adminName}</td>
                                                    <td className="px-6 py-3">
                                                        <span className={`px-2 py-0.5 rounded text-xs font-bold 
                                                            ${l.action === 'UPLOAD' ? 'bg-blue-100 text-blue-700' : 
                                                              l.action === 'DELETE' ? 'bg-red-100 text-red-700' : 
                                                              'bg-yellow-100 text-yellow-700'}`}>
                                                            {l.action}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-3 text-gray-800">{l.targetTitle}</td>
                                                    <td className="px-6 py-3 text-gray-500 text-xs">{l.details}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </motion.div>
                        </div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminDashboard;