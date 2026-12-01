const mongoose = require('mongoose');

const authoritySchema = new mongoose.Schema({
  authorityId: { type: String, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  code: { type: String, unique: true, trim: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'AuthorityCategory' },
  description: { type: String, default: '' },
  applicableScope: {
    type: String,
    enum: ['Organization Level', 'Department Level', 'Role Level', 'Employee Specific'],
    default: 'Department Level'
  },
  status: { type: String, enum: ['Active', 'Suspended', 'Revoked'], default: 'Active' },
  linkedDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  linkedRole: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
  linkedGoalType: { type: String },
  financialApprovalLimit: { type: Number },
  maxDelegationLevel: { type: Number, default: 1 },
  canDelegate: { type: Boolean, default: false },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

authoritySchema.index({ is_deleted: 1, status: 1 });

authoritySchema.pre('save', async function(next) {
  if (this.isNew && !this.authorityId) {
    const count = await mongoose.model('Authority').countDocuments();
    this.authorityId = 'AUTH-' + String(count + 1).padStart(4, '0');
  }
  if (this.isNew && !this.code) {
    this.code = 'AUTH_' + this.name.replace(/\s+/g, '_').toUpperCase().substring(0, 20);
  }
  next();
});

module.exports = mongoose.model('Authority', authoritySchema);
