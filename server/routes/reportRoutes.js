const express = require('express');
const router = express.Router();
const { getPublicReports, getAdminReports, createReport, updateReport, deleteReport } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

// Public Route
router.get('/', getPublicReports);

// Admin Routes (Protected)
router.get('/admin', protect, getAdminReports);
router.post('/', protect, upload.single('file'), createReport);
router.put('/:id', protect, upload.single('file'), updateReport);
router.delete('/:id', protect, deleteReport);

module.exports = router;