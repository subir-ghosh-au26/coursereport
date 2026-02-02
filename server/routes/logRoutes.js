const express = require('express');
const router = express.Router();
const { getLogs } = require('../controllers/logController');
const { protect, superAdmin } = require('../middleware/authMiddleware');

router.get('/', protect, superAdmin, getLogs);

module.exports = router;