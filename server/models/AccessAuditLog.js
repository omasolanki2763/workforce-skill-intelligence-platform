const mongoose = require('mongoose');

const accessAuditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actionType: { type: String, required: true }, // e.g., 'GRANT_PERMISSION', 'REVOKE_PERMISSION', 'CREATE_OVERRIDE'
  entityType: { type: String, required: true }, // 'RolePermission', 'EmployeePermissionOverride', 'AuthorityDelegation', etc.
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
  oldValue: { type: mongoose.Schema.Types.Mixed }, // JSON representation of old state
  newValue: { type: mongoose.Schema.Types.Mixed }, // JSON representation of new state
  ipAddress: { type: String },
  userAgent: { type: String },
  is_deleted: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AccessAuditLog', accessAuditLogSchema);
