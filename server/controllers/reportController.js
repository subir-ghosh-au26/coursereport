const Report = require('../models/Report');
const AuditLog = require('../models/AuditLog');
const fs = require('fs');
const path = require('path');
const { cloudinary } = require('../middleware/uploadMiddleware');

// Public: Get only published reports
const getPublicReports = async (req, res) => {
    try {
        const reports = await Report.find({ isPublished: true }).sort({ startDate: -1 });
        res.json(reports);
    } catch (error) { res.status(500).json({ message: error.message }); }
};

// Admin: Get ALL reports
const getAdminReports = async (req, res) => {
    try {
        const reports = await Report.find({}).sort({ startDate: -1 });
        res.json(reports);
    } catch (error) { res.status(500).json({ message: error.message }); }
};

// CREATE
const createReport = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
        const { title, startDate, endDate } = req.body;

        const report = await Report.create({
            title, startDate, endDate,
            filename: req.file.filename, // Public ID
            fileUrl: req.file.path,      // The HTTPS URL
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            size: req.file.size
        });
         await AuditLog.create({
            adminId: req.user._id,
            adminName: req.user.username,
            action: 'UPLOAD',
            targetTitle: title,
            details: `Uploaded file: ${req.file.originalname}`
        });
        res.status(201).json(report);
    } catch (error) { res.status(500).json({ message: error.message }); }
};

const updateReport = async (req, res) => {
    try {
        const report = await Report.findById(req.params.id);
        if (!report) return res.status(404).json({ message: 'Report not found' });

        let logDetails = "Updated report details";

        if (req.file) {
            if (report.filename) await cloudinary.uploader.destroy(report.filename, { resource_type: 'raw' });
            report.filename = req.file.filename;
            report.fileUrl = req.file.path;
            report.originalName = req.file.originalname;
            logDetails = "Replaced file and updated details";
        }

        report.title = req.body.title || report.title;
        report.startDate = req.body.startDate || report.startDate;
        report.endDate = req.body.endDate || report.endDate;
        
        // Handle Toggle specifically for logging
        if (req.body.isPublished !== undefined) {
            report.isPublished = req.body.isPublished;
            logDetails = `Changed status to ${req.body.isPublished ? 'Published' : 'Hidden'}`;
            
            // Log Toggle Action
            await AuditLog.create({
                adminId: req.user._id,
                adminName: req.user.username,
                action: 'TOGGLE_STATUS',
                targetTitle: report.title,
                details: logDetails
            });
        } else {
             // Log General Update
             await AuditLog.create({
                adminId: req.user._id,
                adminName: req.user.username,
                action: 'UPDATE',
                targetTitle: report.title,
                details: logDetails
            });
        }

        const updatedReport = await report.save();
        res.json(updatedReport);
    } catch (error) { res.status(500).json({ message: error.message }); }
};

// DELETE (With Log)
const deleteReport = async (req, res) => {
    try {
        const report = await Report.findById(req.params.id);
        if (!report) return res.status(404).json({ message: 'Report not found' });

        if (report.filename) await cloudinary.uploader.destroy(report.filename, { resource_type: 'raw' });

        const titleBackup = report.title; // Save title for log
        await report.deleteOne();

        // LOGGING
        await AuditLog.create({
            adminId: req.user._id,
            adminName: req.user.username,
            action: 'DELETE',
            targetTitle: titleBackup,
            details: 'Deleted report permanently'
        });

        res.json({ message: 'Report removed' });
    } catch (error) { res.status(500).json({ message: error.message }); }
};
module.exports = {
    getPublicReports,
    getAdminReports,
    createReport,
    updateReport,
    deleteReport
};