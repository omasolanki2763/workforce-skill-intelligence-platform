require('../../setup');
const User = require('../../../models/User');

describe('User model', () => {
  const baseUser = {
    fullName: 'Test User',
    fathersName: 'Father Name',
    gender: 'Male',
    mobile: '+911234567890',
    email: 'test@bisag.local',
    dob: new Date('1995-01-01'),
    permanentAddress: 'BISAG-N, Gandhinagar',
    state: 'Gujarat',
    password: 'Test@12345',
  };

  it('hashes password before save', async () => {
    const user = await User.create(baseUser);
    expect(user.password).not.toBe('Test@12345');
    expect(user.password.startsWith('$2')).toBe(true); // bcrypt prefix
  });

  it('comparePassword returns true for correct password', async () => {
    const user = await User.create(baseUser);
    const match = await user.comparePassword('Test@12345');
    expect(match).toBe(true);
  });

  it('comparePassword returns false for wrong password', async () => {
    const user = await User.create(baseUser);
    const match = await user.comparePassword('WrongPassword');
    expect(match).toBe(false);
  });

  it('generates OTP and validates it', async () => {
    const user = await User.create(baseUser);
    const otp = user.generateOtp('emailVerification');
    expect(otp).toMatch(/^\d{6}$/);
    expect(user.isOtpValid(otp, 'emailVerification')).toBe(true);
    expect(user.isOtpValid('000000', 'emailVerification')).toBe(false);
  });

  it('defaults role to user', async () => {
    const user = await User.create(baseUser);
    expect(user.role).toBe('user');
  });

  it('rejects duplicate email', async () => {
    await User.create(baseUser);
    await expect(User.create({ ...baseUser, email: 'TEST@bisag.local' })).rejects.toThrow();
  });
});
