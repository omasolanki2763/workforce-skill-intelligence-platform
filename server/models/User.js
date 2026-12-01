const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Education Schema
const educationSchema = new mongoose.Schema({
  tenth: {
    board: { type: String, trim: true },
    passingYear: { type: Number, min: 1950, max: new Date().getFullYear() + 1 },
    percentage: { type: Number, min: 0, max: 100 },
    marksheetUrl: {
      type: String,
      get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
    },
    verified: { type: Boolean, default: false }
  },
  twelfth: {
    board: { type: String, trim: true },
    passingYear: { type: Number, min: 1950, max: new Date().getFullYear() + 1 },
    percentage: { type: Number, min: 0, max: 100 },
    marksheetUrl: {
      type: String,
      get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
    },
    verified: { type: Boolean, default: false }
  },
  graduation: {
    degree: { type: String, trim: true },
    specialization: { type: String, trim: true, default: '' },
    passingYear: { type: Number, min: 1950, max: new Date().getFullYear() + 1 },
    cgpa: { type: Number, min: 0, max: 10 },
    percentage: { type: Number, min: 0, max: 100 },
    marksheetUrl: {
      type: String,
      get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
    },
    verified: { type: Boolean, default: false }
  },
  qualifyingDegree: {
    degree: { type: String, trim: true },
    specialization: { type: String, trim: true, default: '' },
    cgpa: { type: Number, min: 0, max: 10 },
    percentage: { type: Number, min: 0, max: 100 },
    marksheetUrl: {
      type: String,
      get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
    },
    verified: { type: Boolean, default: false }
  }
}, { _id: false, toJSON: { getters: true }, toObject: { getters: true } });

const userSchema = new mongoose.Schema({
  // ============ PERSONAL DETAILS ============
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    minlength: [3, 'Full name must be at least 3 characters long'],
    maxlength: [100, 'Full name cannot exceed 100 characters'],
    validate: {
      validator: (v) => /^[A-Za-z\s.]+$/.test(v),
      message: 'Full name should contain only letters, spaces, and dots'
    }
  },
  fathersName: {
    type: String,
    required: [true, "Father's name is required"],
    trim: true,
    minlength: [3, "Father's name must be at least 3 characters long"],
    maxlength: [100, "Father's name cannot exceed 100 characters"],
    validate: {
      validator: (v) => /^[A-Za-z\s.]+$/.test(v),
      message: "Father's name should contain only letters, spaces, and dots"
    }
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: { values: ['Male', 'Female', 'Other'], message: 'Gender must be Male, Female, or Other' },
    trim: true
  },
  mobile: {
    type: String,
    required: [true, 'Mobile number is required'],
    validate: {
      validator: (v) => /^\+?[1-9]\d{1,14}$/.test(v),
      message: 'Please enter a valid mobile number with country code'
    }
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      message: 'Please enter a valid email address'
    }
  },
  dob: {
    type: Date,
    required: [true, 'Date of birth is required'],
    validate: {
      validator: (v) => v <= new Date(),
      message: 'Date of birth cannot be in the future'
    }
  },
  permanentAddress: {
    type: String,
    required: [true, 'Permanent address is required'],
    trim: true,
    minlength: [10, 'Address must be at least 10 characters long'],
    maxlength: [500, 'Address cannot exceed 500 characters']
  },
  state: { type: String, required: [true, 'State is required'], trim: true },

  // ============ EDUCATION ============
  education: { type: educationSchema, default: () => ({}) },

  // ============ FILES ============
  resumeUrl: {
    type: String,
    get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
  },
  identityProofUrl: {
    type: String,
    default: null,
    get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
  },
  profileImage: {
    type: String,
    default: '',
    get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
  },

  // ============ AUTHENTICATION ============
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long']
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'depthead'],
    default: 'user'
  },

  // ============ EMAIL VERIFICATION ============
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationOtp: { type: String },
  emailVerificationOtpExpires: { type: Date },
  emailVerificationAttempts: { type: Number, default: 0 },
  emailOtpResendAttempts: { type: Number, default: 0 },
  lastEmailOtpSent: { type: Date },

  // ============ PASSWORD RESET ============
  passwordResetOtp: { type: String },
  passwordResetOtpExpires: { type: Date },
  refreshToken: { type: String, select: false }, // httpOnly cookie-based refresh token
  passwordResetAttempts: { type: Number, default: 0 },

  // ============ ADMIN FIELDS ============
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'shortlisted', 'eligible'],
    default: 'pending'
  },
  adminNotes: { type: String, default: '' },
  selectedForDegree: { type: String, default: '' },

  // ============ ADVERTISEMENTS (array — mainBody superset) ============
  advertisements: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Advertisement', default: [] }],

  // Legacy singular ref (loginRegistration compat)
  advertisement: { type: mongoose.Schema.Types.ObjectId, ref: 'Advertisement', default: null },

  // ============ INTERVIEW & PANEL (mainBody) ============
  panelAssignments: [{
    advertisementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Advertisement' },
    panelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Panel' },
    assignedAt: { type: Date, default: Date.now }
  }],
  interviewSchedule: {
    scheduledDate: { type: Date, default: null },
    scheduledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    scheduledAt: { type: Date, default: null }
  },
  interviewEmailSent: {
    sent: { type: Boolean, default: false },
    sentAt: { type: Date, default: null },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  interviewMarks: { type: Number, min: 0, max: 100, default: 0 },
  advertisementMarks: [{
    advertisementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Advertisement', required: true },
    marks: { type: Number, min: 0, max: 100, default: 0 },
    interviewSchedule: {
      scheduledDate: { type: Date, default: null },
      scheduledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      scheduledAt: { type: Date, default: null }
    },
    interviewEmailSent: {
      sent: { type: Boolean, default: false },
      sentAt: { type: Date, default: null },
      sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },
    assignedAt: { type: Date, default: Date.now }
  }],

  // ============ SKILLS (mainBody) ============
  skillSets: {
    technical: [{ type: String, trim: true }],
    creative: [{ type: String, trim: true }],
    cognitive: [{ type: String, trim: true }],
    tools: [{ type: String, trim: true }],
    ethics: [{ type: String, trim: true }]
  },

  // ============ EMPLOYEE LINK (new — links applicant-User to staff-Employee) ============
  employeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },

  // ============ BULK UPLOAD FLAG (mainBody) ============
  dummyuser: { type: Boolean, default: false },

  // ============ TIMESTAMPS ============
  createdAt: { type: Date, default: Date.now, immutable: true },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true,
  toJSON: { getters: true },
  toObject: { getters: true }
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateOtp = function (type = 'emailVerification') {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const isEmail = type === 'emailVerification' || type === 'email';
  if (isEmail) {
    this.emailVerificationOtp = otp;
    this.emailVerificationOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min
  } else {
    this.passwordResetOtp = otp;
    this.passwordResetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
  }
  return otp;
};

userSchema.methods.isOtpValid = function (otp, type = 'emailVerification') {
  const isEmail = type === 'emailVerification' || type === 'email';
  const otpField = isEmail ? 'emailVerificationOtp' : 'passwordResetOtp';
  const expiresField = isEmail ? 'emailVerificationOtpExpires' : 'passwordResetOtpExpires';
  return this[otpField] === otp && this[expiresField] > new Date();
};

userSchema.methods.resetVerificationAttempts = function () {
  this.emailVerificationAttempts = 0;
  return this.save();
};

userSchema.virtual('age').get(function () {
  const today = new Date();
  const birthDate = new Date(this.dob);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
});

userSchema.virtual('overallPercentage').get(function () {
  const percentages = [];
  if (this.education?.tenth?.percentage) percentages.push(this.education.tenth.percentage);
  if (this.education?.twelfth?.percentage) percentages.push(this.education.twelfth.percentage);
  if (this.education?.graduation?.percentage) percentages.push(this.education.graduation.percentage);
  if (this.education?.qualifyingDegree?.percentage) percentages.push(this.education.qualifyingDegree.percentage);
  if (percentages.length === 0) return 0;
  return (percentages.reduce((a, b) => a + b, 0) / percentages.length).toFixed(2);
});

userSchema.statics.findByMobile = function (mobile) {
  return this.findOne({
    mobile: {
      $regex: new RegExp(mobile.replace(/[^\d+]/g, '').replace('+', '\\+?')),
      $options: 'i'
    }
  });
};

userSchema.statics.findByEmail = function (email) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.filterCandidates = async function (filters = {}) {
  const query = {};
  if (filters.passingYear) {
    const yr = parseInt(filters.passingYear);
    query.$or = [
      { 'education.tenth.passingYear': yr },
      { 'education.twelfth.passingYear': yr },
      { 'education.graduation.passingYear': yr }
    ];
    if (filters.includeQualifying) query.$or.push({ 'education.qualifyingDegree.passingYear': yr });
  }
  if (filters.minPercentage) {
    const pct = parseFloat(filters.minPercentage);
    query.$or = [
      { 'education.tenth.percentage': { $gte: pct } },
      { 'education.twelfth.percentage': { $gte: pct } },
      { 'education.graduation.percentage': { $gte: pct } }
    ];
    if (filters.includeQualifying) query.$or.push({ 'education.qualifyingDegree.percentage': { $gte: pct } });
  }
  if (filters.degree) {
    query.$or = [
      { 'education.graduation.degree': { $regex: filters.degree, $options: 'i' } },
      { 'education.qualifyingDegree.degree': { $regex: filters.degree, $options: 'i' } }
    ];
  }
  if (filters.status) query.status = filters.status;
  if (filters.state) query.state = { $regex: filters.state, $options: 'i' };
  return this.find(query).select('-password -__v').sort({ createdAt: -1 });
};

userSchema.statics.getDegreeCandidates = function (degreeType) {
  let query = {};
  switch (degreeType) {
    case 'graduation':
      query = { 'education.graduation': { $exists: true, $ne: null } };
      break;
    case 'qualifying':
      query = { 'education.qualifyingDegree': { $exists: true, $ne: null } };
      break;
    case 'both':
      query = {
        $and: [
          { 'education.graduation': { $exists: true, $ne: null } },
          { 'education.qualifyingDegree': { $exists: true, $ne: null } }
        ]
      };
      break;
    case 'graduation-only':
      query = {
        'education.graduation': { $exists: true, $ne: null },
        'education.qualifyingDegree': { $exists: false }
      };
      break;
    default:
      query = {};
  }
  return this.find(query).select('-password -__v').sort({ createdAt: -1 });
};

// ─── Indexes ────────────────────────────────────────────────
userSchema.index({ status: 1, role: 1 });           // admin user management queries
userSchema.index({ createdAt: -1 });                 // dashboard recent users sort

module.exports = mongoose.model('User', userSchema);
