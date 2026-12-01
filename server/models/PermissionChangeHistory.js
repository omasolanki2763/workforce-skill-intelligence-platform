const mongoose = require('mongoose');

const permissionChangeHistorySchema = new mongoose.Schema({
  entityType: { type: String, required: true, enum: ['Role', 'Employee'] }, // 'Role', 'Employee'
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true }, // ID of the role or employee
  version: { type: Number, required: true, default: 1 },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  changeSummary: { type: String }, // Short description of change
  previousPermissions: { type: mongoose.Schema.Types.Mixed },
  newPermissions: { type: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PermissionChangeHistory', permissionChangeHistorySchema);
