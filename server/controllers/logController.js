const AuditLog = require('../models/AuditLog');

// @desc    Get all logs
// @route   GET /api/logs
// @access  SuperAdmin
const getLogs = async (req, res) => {
    try {
        // Sort newest first
        const logs = await AuditLog.find().sort({ createdAt: -1 });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getLogs };