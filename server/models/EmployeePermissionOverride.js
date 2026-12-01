const mongoose = require('mongoose');

const employeePermissionOverrideSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  module: { 
    type: String,
    enum: ['HR', 'Projects', 'Goals', 'Authority', 'Reports', 'Admin Panel', 'Audit Logs'],
    required: true 
  },
  overrideType: { 
    type: String, 
    enum: ['Grant Additional', 'Restrict Existing'], 
    required: true 
  },
  overriddenPermissions: {
    read: { type: Boolean },
    create: { type: Boolean },
    edit: { type: Boolean },
    delete: { type: Boolean },
    approve: { type: Boolean },
    reject: { type: Boolean },
    adminControl: { type: Boolean }
  },
  advancedControlsOverride: {
    financialApprovalLimit: { type: Number },
    goalApprovalAuthority: { type: Boolean },
    departmentDataRestriction: { type: String, enum: ['Only Own Dept', 'Cross Dept', 'Global'] },
    visibilityControl: { type: String, enum: ['Self', 'Team', 'Department', 'Organization'] }
  },
  justificationNote: { type: String, required: true },
  effectiveFrom: { type: Date, required: true },
  expiryDate: { type: Date, required: true }, // Can auto-expire
  status: { type: String, enum: ['Active', 'Expired', 'Revoked'], default: 'Active' },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('EmployeePermissionOverride', employeePermissionOverrideSchema);
