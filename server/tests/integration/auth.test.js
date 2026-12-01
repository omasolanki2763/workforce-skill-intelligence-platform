require('../setup');
const request = require('supertest');
const app = require('../../server');

describe('POST /api/auth/register → login → verify', () => {
  const user = {
    fullName: 'Integration Tester',
    fathersName: 'Test Father',
    gender: 'Male',
    mobile: '+919876543210',
    email: 'inttest@bisag.local',
    dob: '1995-06-15',
    permanentAddress: 'Test Address, BISAG-N',
    state: 'Gujarat',
    password: 'Test@12345',
    confirmPassword: 'Test@12345',
  };

  it('registers a new user', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
  });

  it('prevents duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send(user);
    expect([400, 409]).toContain(res.status);
  });

  it('rejects login with wrong password', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'WrongPass' });
    expect([400, 401, 403]).toContain(res.status);
  });
});
