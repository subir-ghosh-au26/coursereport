const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    adminName: { type: String, required: true },
    action: { 
        type: String, 
        enum: ['UPLOAD', 'UPDATE', 'DELETE', 'TOGGLE_STATUS'], 
        required: true 
    },
    targetTitle: { type: String, required: true },
    details: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditLogSchema);