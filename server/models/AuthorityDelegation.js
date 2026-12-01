const mongoose = require('mongoose');

const authorityDelegationSchema = new mongoose.Schema({
  delegatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true }, // User who is delegating
  delegatedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true }, // User receiving delegation
  authorityType: { 
    type: String, 
    enum: ['Administrative', 'Financial', 'Operational', 'Strategic', 'HR', 'Project', 'Goal Management', 'Reports & Analytics', 'System Configuration'],
    required: true 
  },
  scope: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true }, // Auto-expires
  reason: { type: String, required: true },
  status: { type: String, enum: ['Active', 'Expired', 'Revoked'], default: 'Active' },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('AuthorityDelegation', authorityDelegationSchema);
