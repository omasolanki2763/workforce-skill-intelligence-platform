const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const { department, role } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    const q = { is_deleted: { $ne: true } };
    if (department) q.department = department;
    if (role) q.role = role;

    const [employees, total] = await Promise.all([
      Employee.find(q)
        .populate('department', 'name code')
        .populate('role', 'title code')
        .sort({ fullName: 1 })
        .skip(skip)
        .limit(limit),
      Employee.countDocuments(q),
    ]);

    res.json({ success: true, data: employees, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { fullName, email, mobile, department, role, user, status, joiningDate } = req.body;
    if (!fullName?.trim()) return res.status(400).json({ success: false, message: 'Full name is required' });
    const emp = await Employee.create({
      fullName: fullName.trim(),
      email: email?.trim(),
      mobile: mobile?.trim(),
      department,
      role,
      user,
      status: status || 'Active',
      joiningDate: joiningDate ? new Date(joiningDate) : undefined
    });
    await logAudit(req, 'Employee', emp._id, 'CREATE', { fullName: emp.fullName });
    res.status(201).json({ success: true, data: await emp.populate(['department', 'role']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const emp = await Employee.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!emp) return res.status(404).json({ success: false, message: 'Not found' });
    const updates = ['fullName', 'email', 'mobile', 'department', 'role', 'user', 'status', 'joiningDate'];
    updates.forEach(f => { if (req.body[f] !== undefined) emp[f] = req.body[f]; });
    if (req.body.joiningDate) emp.joiningDate = new Date(req.body.joiningDate);
    await emp.save();
    await logAudit(req, 'Employee', emp._id, 'UPDATE', req.body);
    res.json({ success: true, data: await emp.populate(['department', 'role']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const emp = await Employee.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!emp) return res.status(404).json({ success: false, message: 'Not found' });
    emp.is_deleted = true;
    emp.deletedAt = new Date();
    emp.deletedBy = req.userId;
    await emp.save();
    await logAudit(req, 'Employee', emp._id, 'SOFT_DELETE', { fullName: emp.fullName });
    res.json({ success: true, message: 'Soft deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
