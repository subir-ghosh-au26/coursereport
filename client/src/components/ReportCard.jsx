import { motion } from 'framer-motion';
import { FaFilePdf, FaFileWord, FaCalendarAlt, FaArrowRight } from 'react-icons/fa';
import { format } from 'date-fns';

const ReportCard = ({ report, onClick }) => {
    const isPdf = report.filename.toLowerCase().endsWith('.pdf');
    
    // Safe Date Logic
    const startDate = report.startDate || report.date;
    const endDate = report.endDate || report.date;
    const dateObj = startDate ? new Date(startDate) : null;
    
    const formatDateRange = (s, e) => {
        if(!s) return "N/A";
        const start = new Date(s);
        const end = new Date(e);
        return `${format(start, 'MMM dd')} - ${format(end, 'MMM dd, yyyy')}`;
    };

    return (
        <motion.div
            layoutId={`card-${report._id}`}
            onClick={onClick}
            whileHover={{ y: -10 }}
            className="bg-white/90 backdrop-blur-xl rounded-3xl p-6 cursor-pointer relative overflow-hidden group shadow-lg hover:shadow-2xl hover:bg-white transition-all duration-300 border border-white/50"
        >
            {/* Top Color Bar */}
            <div className={`absolute top-0 left-0 w-full h-2 ${isPdf ? 'bg-red-500' : 'bg-blue-600'}`}></div>

            <div className="flex justify-between items-start mb-6 mt-2">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-inner ${isPdf ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-600'}`}>
                    {isPdf ? <FaFilePdf /> : <FaFileWord />}
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full uppercase tracking-wide">
                    <FaCalendarAlt />
                    {formatDateRange(startDate, endDate)}
                </div>
            </div>

            <motion.h3 className="text-xl font-bold text-gray-800 leading-tight mb-2 group-hover:text-indigo-600 transition-colors line-clamp-2">
                {report.title}
            </motion.h3>

            <div className="flex items-center gap-2 text-sm text-gray-400 font-medium group-hover:text-indigo-500 transition-colors mt-4">
                <span>Read Report</span>
                <FaArrowRight className="text-xs transform group-hover:translate-x-1 transition-transform" />
            </div>
        </motion.div>
    );
};

export default ReportCard;