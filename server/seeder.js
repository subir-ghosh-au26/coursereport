const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const importData = async () => {
    try {
        // 1. Clear existing users
        await User.deleteMany(); 
        console.log('Old users removed...');

        const users = [
            {
                username: 'superadmin',
                password: 'password123',
                role: 'superadmin'
            },
            {
                username: 'admin1',
                password: 'password123',
                role: 'admin'
            },
            {
                username: 'admin2',
                password: 'password123',
                role: 'admin'
            }
        ];

        // 2. Create users ONE BY ONE to trigger the hashing middleware
        for (const user of users) {
            await User.create(user);
        }
        
        console.log('Users Imported Successfully!');
        process.exit();
    } catch (error) {
        console.error('Error importing data:', error);
        process.exit(1);
    }
};

importData();