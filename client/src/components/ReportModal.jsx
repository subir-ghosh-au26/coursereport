import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaDownload, FaTimes, FaExternalLinkAlt, FaCalendar, FaExclamationTriangle, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { format } from 'date-fns';
import { Document, Page, pdfjs } from 'react-pdf';


pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

// Import default styles for text selection overlays
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

const ReportModal = ({ report, onClose }) => {
    const fileUrl = report.fileUrl || `${import.meta.env.VITE_API_URL}/uploads/${report.filename}`;
    const isPdf = report.filename.toLowerCase().endsWith('.pdf');
    
    // State for PDF Viewer
    const [numPages, setNumPages] = useState(null);
    const [containerWidth, setContainerWidth] = useState(600); // Default width

    // Date Logic
    const startDate = report.startDate || report.date;
    const dateObj = startDate ? new Date(startDate) : null;
    const isValidDate = dateObj && !isNaN(dateObj.getTime());

    // Word Viewer URL
    const officeViewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;

    // Handle Window Resize for Responsive PDF
    useEffect(() => {
        const updateWidth = () => {
            const modalWidth = document.getElementById('pdf-container')?.clientWidth || 600;
            setContainerWidth(modalWidth - 40); // Subtract padding
        };
        
        window.addEventListener('resize', updateWidth);
        // Initial delay to let modal render
        setTimeout(updateWidth, 100); 

        return () => window.removeEventListener('resize', updateWidth);
    }, []);

    function onDocumentLoadSuccess({ numPages }) {
        setNumPages(numPages);
    }

    return (
        <>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/80 backdrop-blur-md z-40"
                onClick={onClose}
            />

            <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none p-4 md:p-6">
                <motion.div
                    layoutId={`card-${report._id}`}
                    className="w-full max-w-5xl h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col pointer-events-auto"
                >
                    {/* --- HEADER --- */}
                    <div className="flex-none p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50 z-10 shadow-sm">
                        <div>
                            <h2 className="text-xl md:text-2xl font-bold text-gray-800 line-clamp-1">{report.title}</h2>
                            <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
                                <FaCalendar className="text-indigo-500" /> 
                                {isValidDate ? format(new Date(startDate), 'MMM dd, yyyy') : 'Date N/A'}
                            </p>
                        </div>
                        <button 
                            onClick={onClose} 
                            className="p-2 bg-white border border-gray-200 hover:bg-red-50 hover:border-red-200 hover:text-red-500 rounded-full transition shadow-sm"
                        >
                            <FaTimes size={18} />
                        </button>
                    </div>

                    {/* --- DOCUMENT VIEWER AREA --- */}
                    <div id="pdf-container" className="flex-1 bg-gray-100/50 relative overflow-y-auto scrollbar-thin scrollbar-thumb-indigo-200 scrollbar-track-gray-100">
                        {isPdf ? (
                            <div className="flex flex-col items-center py-8 min-h-full">
                                <Document
                                    file={fileUrl}
                                    onLoadSuccess={onDocumentLoadSuccess}
                                    loading={
                                        <div className="flex flex-col items-center mt-20">
                                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
                                            <p className="mt-4 text-gray-500 font-medium">Loading Document...</p>
                                        </div>
                                    }
                                    error={
                                        <div className="mt-20 text-center">
                                            <p className="text-red-500 font-bold mb-2">Failed to load PDF</p>
                                            <a href={fileUrl} download className="text-indigo-600 underline">Download directly</a>
                                        </div>
                                    }
                                >
                                    {/* Render All Pages */}
                                    {Array.from(new Array(numPages), (el, index) => (
                                        <div key={`page_${index + 1}`} className="mb-6 shadow-xl border border-gray-200">
                                            <Page 
                                                pageNumber={index + 1} 
                                                width={containerWidth} 
                                                renderTextLayer={true} 
                                                renderAnnotationLayer={true}
                                                className="bg-white"
                                            />
                                        </div>
                                    ))}
                                </Document>
                            </div>
                        ) : (
                            /* Word Doc Fallback */
                            <div className="w-full h-full relative">
                                <iframe
                                    src={officeViewerUrl}
                                    className="w-full h-full border-none"
                                    title="Document Preview"
                                />
                                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-yellow-100 text-yellow-800 text-xs px-4 py-2 rounded-full shadow-lg border border-yellow-200 flex items-center gap-2 opacity-80 hover:opacity-100 transition">
                                    <FaExclamationTriangle />
                                    <span>For best results with Word files, please Download.</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* --- FOOTER --- */}
                    <div className="flex-none p-4 md:p-5 border-t border-gray-100 bg-white flex flex-col md:flex-row justify-between items-center gap-4 z-10">
                        <span className="text-xs text-gray-400 font-mono truncate max-w-xs">
                            {report.originalName || report.filename}
                        </span>
                        <div className="flex gap-3 w-full md:w-auto">
                            <a 
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 md:flex-none justify-center px-5 py-2.5 rounded-xl font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition flex items-center gap-2"
                            >
                                <FaExternalLinkAlt /> <span className="md:inline">Open New Tab</span>
                            </a>
                            <a 
                                href={fileUrl}
                                download
                                className="flex-1 md:flex-none justify-center px-5 py-2.5 rounded-xl font-medium bg-gray-900 text-white hover:bg-gray-800 shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5 flex items-center gap-2"
                            >
                                <FaDownload /> Download
                            </a>
                        </div>
                    </div>
                </motion.div>
            </div>
        </>
    );
};

export default ReportModal;