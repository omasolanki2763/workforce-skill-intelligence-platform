const mongoose = require('mongoose');

// Extended Employee: loginRegistration base + skills[] array for skill-gap integration
const employeeSchema = new mongoose.Schema({
  employeeCode: { type: String, unique: true, trim: true },
  fullName: { type: String, required: true, trim: true },
  email: { type: String, trim: true },
  mobile: { type: String, trim: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
  currentRole: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' }, // alias kept for clarity
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['Active', 'Inactive', 'On Leave'], default: 'Active' },
  joiningDate: { type: Date },

  // ============ SKILL ASSESSMENTS (new — for skill-gap integration) ============
  skills: [{
    skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill' },
    proficiencyLevel: { type: Number, min: 1, max: 10, required: true },
    context: { type: String, trim: true, default: '' }, // "Used in 3 GIS projects"
    selfAssessed: { type: Boolean, default: true },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date }
  }],

  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

employeeSchema.index({ is_deleted: 1, department: 1, role: 1 });

employeeSchema.pre('save', async function (next) {
  if (this.isNew && !this.employeeCode) {
    const count = await mongoose.model('Employee').countDocuments();
    this.employeeCode = 'EMP-' + String(count + 1).padStart(5, '0');
  }
  next();
});

module.exports = mongoose.model('Employee', employeeSchema);
