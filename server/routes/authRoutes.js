const express = require('express');
const router = express.Router();
const { authUser,registerAdmin } = require('../controllers/authController');
const { protect, superAdmin } = require('../middleware/authMiddleware');


router.post('/login', authUser);
router.post('/register', protect, superAdmin, registerAdmin);
module.exports = router;