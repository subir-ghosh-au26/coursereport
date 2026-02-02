import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FaSearch, FaLayerGroup, FaFilter, FaCalendarAlt, FaTimes, FaUndo, FaFolderOpen, FaArrowLeft, FaChevronRight, FaChartLine } from 'react-icons/fa';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'; // New Import
import api from '../api/axios';
import ReportCard from '../components/ReportCard';
import ReportModal from '../components/ReportModal';
import { BRAND } from '../constants';
import { format } from 'date-fns';

const PublicFeed = () => {
    // --- STATE ---
    const [rawReports, setRawReports] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Navigation State
    const [selectedYear, setSelectedYear] = useState(null); 
    const [selectedMonth, setSelectedMonth] = useState(null); 

    // Filter State
    const [search, setSearch] = useState('');
    const [showFilter, setShowFilter] = useState(false);
    const [dateFilter, setDateFilter] = useState({ start: '', end: '' });
    const [selectedReport, setSelectedReport] = useState(null);

    // --- FETCH DATA ---
    useEffect(() => {
        const fetchReports = async () => {
            try {
                const { data } = await api.get('/api/reports');
                setRawReports(data);
            } catch (err) { console.error(err); } 
            finally { setLoading(false); }
        };
        fetchReports();
    }, []);

    // --- ANALYTICS DATA (New Logic) ---
    const totalReports = rawReports.length;

    const chartData = useMemo(() => {
        const counts = {};
        rawReports.forEach(r => {
            const year = new Date(r.startDate).getFullYear();
            counts[year] = (counts[year] || 0) + 1;
        });
        // Convert to array and Sort by Year Ascending for the graph
        return Object.keys(counts)
            .map(year => ({ year, count: counts[year] }))
            .sort((a, b) => a.year - b.year);
    }, [rawReports]);

    // --- NAVIGATION DATA ---
    const yearsAvailable = useMemo(() => {
        const years = new Set(rawReports.map(r => new Date(r.startDate).getFullYear()));
        return [...years].sort((a, b) => b - a);
    }, [rawReports]);

    const monthsAvailable = useMemo(() => {
        if (!selectedYear) return [];
        const months = new Set();
        rawReports.forEach(r => {
            if (new Date(r.startDate).getFullYear() === selectedYear) {
                months.add(new Date(r.startDate).getMonth());
            }
        });
        return [...months].sort((a, b) => b - a);
    }, [rawReports, selectedYear]);

    // --- FILTERED REPORT LIST ---
    const displayedReports = useMemo(() => {
        if (!selectedYear || selectedMonth === null) return [];
        return rawReports.filter(r => {
            const date = new Date(r.startDate);
            if (date.getFullYear() !== selectedYear) return false;
            if (date.getMonth() !== selectedMonth) return false;

            const matchesTitle = r.title.toLowerCase().includes(search.toLowerCase());
            let matchesDate = true;
            const reportTime = date.getTime();
            if (dateFilter.start) matchesDate = matchesDate && reportTime >= new Date(dateFilter.start).getTime();
            if (dateFilter.end) {
                const endDate = new Date(dateFilter.end);
                endDate.setHours(23, 59, 59, 999);
                matchesDate = matchesDate && reportTime <= endDate.getTime();
            }
            return matchesTitle && matchesDate;
        });
    }, [rawReports, selectedYear, selectedMonth, search, dateFilter]);

    // --- HANDLERS ---
    const handleYearClick = (year) => { setSelectedYear(year); setSelectedMonth(null); };
    const handleMonthClick = (m) => { setSelectedMonth(m); setSearch(''); setDateFilter({ start: '', end: '' }); };
    const handleBack = () => {
        if (selectedMonth !== null) setSelectedMonth(null);
        else if (selectedYear !== null) setSelectedYear(null);
    };
    const clearFilters = () => { setSearch(''); setDateFilter({ start: '', end: '' }); };
    const hasActiveFilters = dateFilter.start || dateFilter.end;
    const getMonthName = (i) => format(new Date().setMonth(i), 'MMMM');

    // Custom Tooltip for Graph
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-gray-900 border border-white/20 p-3 rounded-lg shadow-xl">
                    <p className="text-cyan-400 font-bold">{label}</p>
                    <p className="text-white text-sm">{payload[0].value} Reports</p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 animate-gradient text-white relative font-sans overflow-x-hidden">
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] pointer-events-none"></div>

            {/* --- DASHBOARD HEADER --- */}
            <div className="relative z-10 pt-10 pb-4 px-6 max-w-7xl mx-auto">
                 {/* LOGO & NAME SECTION */}
    <motion.div 
        initial={{ opacity: 0, y: -20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center mb-6"
    >
        {/* Logo Image with Glass Effect */}
        <div className="bg-white/10 p-4 rounded-full backdrop-blur-md border border-white/20 shadow-2xl mb-4 hover:scale-105 transition duration-500">
            <img 
                src={BRAND.logo} 
                alt="Institute Logo" 
                className="h-20 w-auto object-contain drop-shadow-md" 
            />
        </div>

        {/* Institute Name */}
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white drop-shadow-lg">
            {BRAND.name}
        </h1>
        <p className="text-blue-200 text-lg md:text-xl mt-2 font-light tracking-wide uppercase">
            {BRAND.tagline}
        </p>
    </motion.div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center mb-10">
                    
                    {/* LEFT: Title & Stats */}
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-center lg:text-left">
                        <h1 className="text-4xl md:text-6xl font-extrabold mb-4 tracking-tight">
                            Course <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">Report Portal</span>
                        </h1>
                        <p className="text-blue-200 text-lg mb-8 max-w-md mx-auto lg:mx-0">
                            Centralized repository for all academic course reports.
                        </p>
                        
                        {/* Total Count Card */}
                        <div className="inline-flex items-center gap-6 bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl pr-8">
                            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                                <FaChartLine className="text-3xl text-white" />
                            </div>
                            <div className="text-left">
                                <h3 className="text-3xl font-bold text-white leading-none">{totalReports}</h3>
                                <p className="text-sm text-cyan-200 uppercase font-semibold tracking-wider">Total Reports</p>
                            </div>
                        </div>
                    </motion.div>

                    {/* RIGHT: Year-on-Year Graph */}
                    <motion.div 
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} 
                        className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl h-64 w-full relative overflow-hidden"
                    >
                        <h3 className="text-sm text-blue-200 font-bold mb-4 uppercase tracking-wide">Yearly Upload Trends</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="year" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#ffffff30', strokeWidth: 2 }} />
                                <Area type="monotone" dataKey="count" stroke="#22d3ee" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </motion.div>
                </div>

                {/* --- BREADCRUMB NAVIGATION --- */}
                <div className="flex items-center justify-center lg:justify-start gap-2 text-blue-200 text-sm md:text-base font-medium mb-4 border-b border-white/10 pb-4">
                    <button onClick={() => {setSelectedYear(null); setSelectedMonth(null)}} className={`hover:text-white transition ${selectedYear ? 'cursor-pointer' : 'opacity-50 cursor-default'}`}>Archives</button>
                    {selectedYear && (
                        <>
                            <FaChevronRight className="text-xs opacity-50" />
                            <button onClick={() => setSelectedMonth(null)} className={`hover:text-white transition ${selectedMonth !== null ? 'cursor-pointer' : 'opacity-100 cursor-default'}`}>
                                {selectedYear}
                            </button>
                        </>
                    )}
                    {selectedMonth !== null && (
                        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2">
                            <FaChevronRight className="text-xs opacity-50" />
                            <span className="text-white bg-white/10 px-3 py-0.5 rounded-full">{getMonthName(selectedMonth)}</span>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* --- MAIN CONTENT --- */}
            <div className="relative z-10 max-w-7xl mx-auto px-6 pb-20">
                {loading ? (
                    <div className="flex justify-center mt-20"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-400"></div></div>
                ) : (
                    <AnimatePresence mode="wait">
                        
                        {/* VIEW 1: YEAR GRID */}
                        {!selectedYear && (
                            <motion.div
                                key="year-grid"
                                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}
                                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
                            >
                                {yearsAvailable.map((year, index) => (
                                    <motion.div
                                        key={year}
                                        onClick={() => handleYearClick(year)}
                                        whileHover={{ y: -10, scale: 1.02 }} whileTap={{ scale: 0.98 }}
                                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                                        className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 cursor-pointer group hover:bg-white/10 hover:border-cyan-400/50 transition-all duration-300 relative overflow-hidden shadow-xl"
                                    >
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-cyan-500/10 to-transparent rounded-bl-full group-hover:from-cyan-400/20 transition-all"></div>
                                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mb-6 shadow-lg shadow-cyan-500/20 group-hover:scale-110 transition-transform duration-300">
                                            <FaFolderOpen className="text-3xl text-white" />
                                        </div>
                                        <h2 className="text-4xl font-bold text-white mb-2">{year}</h2>
                                        <p className="text-blue-200 text-sm">{rawReports.filter(r => new Date(r.startDate).getFullYear() === year).length} Collections</p>
                                    </motion.div>
                                ))}
                            </motion.div>
                        )}

                        {/* VIEW 2: MONTH GRID */}
                        {selectedYear && selectedMonth === null && (
                            <motion.div
                                key="month-grid"
                                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.3 }}
                            >
                                <div className="mb-6">
                                    <button onClick={handleBack} className="flex items-center gap-2 text-white/70 hover:text-white px-4 py-2 rounded-full transition"><FaArrowLeft /> Back to {selectedYear}</button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                    {monthsAvailable.map((monthIndex, index) => (
                                        <motion.div
                                            key={monthIndex}
                                            onClick={() => handleMonthClick(monthIndex)}
                                            whileHover={{ y: -8, scale: 1.02 }} whileTap={{ scale: 0.98 }}
                                            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                                            className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 cursor-pointer group hover:bg-white/10 hover:border-purple-400/50 transition-all duration-300 relative overflow-hidden shadow-lg"
                                        >
                                            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-purple-500/10 to-transparent rounded-bl-full group-hover:from-purple-400/20 transition-all"></div>
                                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-4 shadow-lg shadow-purple-500/20 group-hover:rotate-12 transition-transform duration-300">
                                                <FaCalendarAlt className="text-2xl text-white" />
                                            </div>
                                            <h2 className="text-2xl font-bold text-white mb-1">{getMonthName(monthIndex)}</h2>
                                            <p className="text-purple-200 text-xs font-semibold uppercase tracking-wider">
                                                {rawReports.filter(r => new Date(r.startDate).getFullYear() === selectedYear && new Date(r.startDate).getMonth() === monthIndex).length} Reports
                                            </p>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.div>
                        )}

                        {/* VIEW 3: REPORT LIST */}
                        {selectedYear && selectedMonth !== null && (
                            <motion.div
                                key="report-list"
                                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.3 }}
                            >
                                <div className="flex flex-col md:flex-row gap-4 mb-8 items-center justify-between">
                                    <button onClick={handleBack} className="flex items-center gap-2 text-white/70 hover:text-white px-4 py-2 rounded-full transition self-start md:self-auto">
                                        <FaArrowLeft /> Back to {getMonthName(selectedMonth)}
                                    </button>

                                    <div className="flex w-full md:w-auto gap-3 flex-1 justify-end">
                                        <div className="relative flex-grow max-w-md group">
                                            <div className="absolute inset-0 bg-cyan-500 rounded-full blur opacity-20 group-hover:opacity-40 transition"></div>
                                            <div className="relative flex items-center bg-white/10 backdrop-blur-md border border-white/10 rounded-full px-5 py-3">
                                                <FaSearch className="text-cyan-200" />
                                                <input type="text" placeholder="Search files..." className="w-full bg-transparent border-none focus:ring-0 text-white placeholder-blue-200/50 ml-3 outline-none" value={search} onChange={(e) => setSearch(e.target.value)} />
                                            </div>
                                        </div>
                                        <button onClick={() => setShowFilter(!showFilter)} className={`relative p-4 rounded-full border border-white/10 transition backdrop-blur-md ${showFilter || hasActiveFilters ? 'bg-yellow-400 text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                                            <FaFilter />
                                            {hasActiveFilters && <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-gray-900"></span>}
                                        </button>
                                    </div>
                                </div>

                                <AnimatePresence>
                                    {showFilter && (
                                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mb-8">
                                            <div className="bg-black/20 border border-white/10 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="text-xs text-blue-200 uppercase font-bold mb-1 block">Start Date</label>
                                                    <input type="date" className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white outline-none focus:border-cyan-400" value={dateFilter.start} onChange={e => setDateFilter({...dateFilter, start: e.target.value})} />
                                                </div>
                                                <div>
                                                    <label className="text-xs text-blue-200 uppercase font-bold mb-1 block">End Date</label>
                                                    <input type="date" className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white outline-none focus:border-cyan-400" value={dateFilter.end} onChange={e => setDateFilter({...dateFilter, end: e.target.value})} />
                                                </div>
                                                {hasActiveFilters && <button onClick={clearFilters} className="col-span-full text-yellow-400 text-sm flex items-center gap-2 hover:underline"><FaUndo /> Reset Dates</button>}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {displayedReports.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {displayedReports.map((report) => (
                                            <ReportCard key={report._id} report={report} onClick={() => setSelectedReport(report)} />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/5 dashed">
                                        <h3 className="text-2xl font-bold text-white/50">No reports found</h3>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                )}
            </div>

            <AnimatePresence>
                {selectedReport && <ReportModal report={selectedReport} onClose={() => setSelectedReport(null)} />}
            </AnimatePresence>
        </div>
    );
};

export default PublicFeed;