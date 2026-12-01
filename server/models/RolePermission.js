const mongoose = require('mongoose');

const rolePermissionSchema = new mongoose.Schema({
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
  module: { 
    type: String, 
    enum: ['HR', 'Projects', 'Goals', 'Authority', 'Reports', 'Admin Panel', 'Audit Logs'],
    required: true
  },
  permissions: {
    read: { type: Boolean, default: false },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false }, // Soft Delete Only
    approve: { type: Boolean, default: false },
    reject: { type: Boolean, default: false },
    adminControl: { type: Boolean, default: false }
  },
  advancedControls: {
    financialApprovalLimit: { type: Number, default: 0 },
    goalApprovalAuthority: { type: Boolean, default: false },
    departmentDataRestriction: { 
      type: String, 
      enum: ['Only Own Dept', 'Cross Dept', 'Global'],
      default: 'Only Own Dept'
    },
    visibilityControl: {
      type: String,
      enum: ['Self', 'Team', 'Department', 'Organization'],
      default: 'Self'
    }
  },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// Prevent duplicate role-module mapping unless deleted
rolePermissionSchema.index({ role: 1, module: 1, is_deleted: 1 }, { unique: true });

module.exports = mongoose.model('RolePermission', rolePermissionSchema);
