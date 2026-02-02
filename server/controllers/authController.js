const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const authUser = async (req, res) => {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (user && (await user.matchPassword(password))) {
        res.json({
            _id: user._id,
            username: user.username,
            role: user.role, // SEND ROLE TO FRONTEND
            token: generateToken(user._id),
        });
    } else {
        res.status(401).json({ message: 'Invalid username or password' });
    }
};

// @desc    Register a new admin
// @route   POST /api/auth/register
// @access  Super Admin only
const registerAdmin = async (req, res) => {
    try {
        const { username, password } = req.body;

        const userExists = await User.findOne({ username });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Create the user (Password hashes automatically in Model)
        const user = await User.create({
            username,
            password,
            role: 'admin' // Force role to be standard admin
        });

        if (user) {
            // Log this action
            await AuditLog.create({
                adminId: req.user._id,
                adminName: req.user.username,
                action: 'UPDATE', // Using UPDATE category for system changes
                targetTitle: `New Admin: ${username}`,
                details: 'Created a new administrative user'
            });

            res.status(201).json({
                _id: user._id,
                username: user.username,
                role: user.role,
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { authUser, registerAdmin };