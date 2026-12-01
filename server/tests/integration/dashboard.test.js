require('../setup');
const request = require('supertest');
const app = require('../../server');
const User = require('../../models/User');
const jwt = require('jsonwebtoken');

let adminToken;

beforeEach(async () => {
  const admin = await User.create({
    fullName: 'Admin User',
    fathersName: 'Admin',
    gender: 'Other',
    mobile: '+911111111111',
    email: 'admin@bisag.local',
    dob: new Date('1990-01-01'),
    permanentAddress: 'BISAG-N, Gandhinagar, Gujarat',
    state: 'Gujarat',
    password: 'Admin@12345',
    role: 'admin',
    status: 'approved',
    isEmailVerified: true,
  });

  adminToken = jwt.sign(
    { userId: admin._id, role: 'admin' },
    process.env.JWT_SECRET || 'fallback-secret-for-dev',
    { expiresIn: '1h' }
  );
});

describe('GET /api/dashboard/summary', () => {
  it('returns summary for admin', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('users');
    expect(res.body.data).toHaveProperty('employees');
    expect(res.body.data).toHaveProperty('fitness');
    expect(res.body.data).toHaveProperty('skillGap');
    expect(res.body.data).toHaveProperty('recruitment');
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/dashboard/summary');
    expect(res.status).toBe(401);
  });
});
