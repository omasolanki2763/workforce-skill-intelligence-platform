const mongoose = require('mongoose');

// Merged Role schema: governance fields (loginRegistration) + fitness fields (mainBody)
const roleSchema = new mongoose.Schema({
  // Auto-generated code (loginRegistration)
  code: { type: String, unique: true, sparse: true, trim: true },

  title: { type: String, required: true, trim: true },

  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },

  // Governance hierarchy (loginRegistration)
  roleLevel: {
    type: String,
    enum: ['Director', 'Deputy Director', 'Manager', 'Team Lead', 'Executive', 'Assistant', 'Consultant'],
  },
  reportsTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },

  // Fitness level (mainBody)
  level: {
    type: String,
    enum: ['Intern', 'Junior', 'Mid', 'Senior', 'Lead', 'Manager']
  },

  employmentType: {
    type: String,
    enum: ['Permanent', 'Contract', 'Consultant', 'Full-time', 'Part-time', 'Internship'],
    default: 'Permanent'
  },

  // Governance descriptors (loginRegistration)
  roleSummary: { type: String, default: '' },
  keyResponsibilities: [{ type: String }],
  keyDeliverables: { type: String, default: '' },
  decisionAuthority: {
    type: String,
    enum: ['Strategic', 'Operational', 'Execution Only'],
    default: 'Operational'
  },
  minimumEducation: { type: String, default: '' },
  preferredEducation: { type: String, default: '' },
  certificationsRequired: { type: String, default: '' },
  minimumExperienceYears: { type: Number, default: 0 },

  // Skills as plain strings for display (loginRegistration)
  technicalSkills: [{ type: String }],
  softSkills: [{ type: String }],

  // Skills with weights for fitness engine (mainBody)
  requiredSkills: [{
    name: { type: String, required: true, trim: true },
    weight: { type: Number, default: 1.0, min: 0, max: 1 }
  }],
  preferredSkills: [{
    name: { type: String, required: true, trim: true },
    weight: { type: Number, default: 0.5, min: 0, max: 1 }
  }],

  // Criteria for TF-IDF fitness engine (mainBody)
  criteriaSet: {
    min10thPercentage: { type: Number, min: 0, max: 100 },
    min12thPercentage: { type: Number, min: 0, max: 100 },
    minGraduationPercentage: { type: Number, min: 0, max: 100 },
    minPGPercentage: { type: Number, min: 0, max: 100 },
    minAge: { type: Number, min: 14 },
    maxAge: { type: Number, min: 14 },
    minimumExperience: { type: Number, default: 0, min: 0 },
    specificDegrees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'DegreeOption' }],
    specializations: [{ type: String, trim: true }]
  },

  // Required degree description (mainBody)
  education: { type: String, trim: true },
  description: { type: String },

  // KPIs and access (loginRegistration)
  linkedKpis: [{ type: String }],
  evaluationFrequency: {
    type: String,
    enum: ['Quarterly', 'Half-Yearly', 'Annual'],
    default: 'Annual'
  },
  accessLevel: {
    type: String,
    enum: ['Read', 'Write', 'Approve', 'Admin'],
    default: 'Read'
  },
  moduleAccess: [{ type: String, enum: ['HR', 'Projects', 'Goals', 'Reports', 'Admin Panel'] }],

  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

roleSchema.index({ is_deleted: 1, department: 1, status: 1 });
roleSchema.index({ title: 1, department: 1, level: 1 }, { unique: true, sparse: true });

roleSchema.pre('save', async function (next) {
  if (this.isNew && !this.code) {
    const count = await mongoose.model('Role').countDocuments();
    this.code = 'ROLE-' + String(count + 1).padStart(4, '0');
  }
  next();
});

module.exports = mongoose.model('Role', roleSchema);
