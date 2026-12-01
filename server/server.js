const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

// ─── Startup Validation ───────────────────────────────────────
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: JWT_SECRET must be set and at least 32 characters in production');
    process.exit(1);
  } else {
    console.warn('WARNING: JWT_SECRET not set or too short — using insecure default for dev');
  }
}

const app = express();

// ─── Security Headers ─────────────────────────────────────────
app.set('trust proxy', 1); // behind Render's proxy (correct client IPs for rate limiting)
app.use(helmet());

// ─── CORS ─────────────────────────────────────────────────────
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map(s => s.trim());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman in dev)
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Rate Limiting ────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 20,
  message: { success: false, message: 'Too many auth attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'Too many requests, please slow down' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
});

app.use('/api/auth', authLimiter);
app.use('/api/', apiLimiter);

// ─── Body Parsing ─────────────────────────────────────────────
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(mongoSanitize());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Database (skip when required by tests — setup.js manages the connection) ─
if (process.env.NODE_ENV !== 'test') {
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/bisagn', {
    maxPoolSize: 50,
    serverSelectionTimeoutMS: 5000,
  })
    .then(async () => {
      console.log('MongoDB connected → bisagn');
      await createAdminIfNotExists();
    })
    .catch(err => {
      console.error('MongoDB connection error:', err.message);
      process.exit(1);
    });
}

// Auto-create admin user on first run
async function createAdminIfNotExists() {
  try {
    const User = require('./models/User');
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@bisag.local').toLowerCase();
    const existing = await User.findOne({ email: adminEmail });
    if (existing) return;

    const adminUser = new User({
      fullName: 'System Administrator',
      fathersName: 'Admin',
      gender: 'Other',
      mobile: '+911234567890',
      email: adminEmail,
      dob: new Date('1990-01-01'),
      permanentAddress: 'BISAG-N, Gandhinagar, Gujarat',
      state: 'Gujarat',
      password: process.env.ADMIN_PASSWORD || 'Admin@12345',
      role: 'admin',
      isEmailVerified: true,
      status: 'approved'
    });
    await adminUser.save();
    console.log(`Admin created: ${adminEmail}`);
  } catch (err) {
    console.error('Admin creation error:', err.message);
  }
}

// ─── Routes ───────────────────────────────────────────────────

// Auth & Users (loginRegistration — full OTP/reset/admin-login)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/employees', require('./routes/employees'));

// Org Structure
app.use('/api/departments', require('./routes/departments'));
app.use('/api/department-types', require('./routes/departmentTypes'));
app.use('/api/department-heads', require('./routes/departmentHeads'));

// Roles & Jobs
app.use('/api/roles', require('./routes/roles'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/job-descriptions', require('./routes/jobDescriptions'));
app.use('/api/degree-options', require('./routes/degreeOptions'));
app.use('/api/advertisements', require('./routes/advertisements'));

// Fitness Matching (mainBody)
app.use('/api/panels', require('./routes/panels'));
app.use('/api/deptheads', require('./routes/deptheads'));
app.use('/api/normalization', require('./routes/normalization'));
app.use('/api/fitnesstfidf', require('./routes/fitnesstfidf'));

// HR Governance (loginRegistration)
app.use('/api/goals', require('./routes/goals'));
app.use('/api/authorities', require('./routes/authorities'));
app.use('/api/authority-assignments', require('./routes/authorityAssignments'));
app.use('/api/access', require('./routes/accessRoutes'));

// Master Data — new Phase 3
app.use('/api/skills', require('./routes/skills'));
app.use('/api/skill-frameworks', require('./routes/skillFrameworks'));
app.use('/api/project-pipelines', require('./routes/projectPipelines'));

// Cross-Module Integration — new Phase 4
app.use('/api/skill-gap', require('./routes/skillGap'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Job progress SSE
app.use('/api/progress', require('./routes/progress'));

// ─── Serve built frontend (single-service deploy) ─────────────
const clientDist = path.join(__dirname, '../client/dist');
if (require('fs').existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// ─── Global Error Handler ──────────────────────────────────────
app.use(require('./middleware/errorHandler'));

// ─── Start (skip when required by tests) ─────────────────────
if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 8000;
  app.listen(PORT, () => {
    console.log(`BISAG-N server running on port ${PORT}`);
  });
}

module.exports = app;
