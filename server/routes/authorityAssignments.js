const express = require('express');
const router = express.Router();
const AuthorityAssignment = require('../models/AuthorityAssignment');
const Authority = require('../models/Authority');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const { authority, role, employee } = req.query;
    const q = { is_deleted: { $ne: true } };
    if (authority) q.authority = authority;
    if (role) q.role = role;
    if (employee) q.employee = employee;
    const assignments = await AuthorityAssignment.find(q)
      .populate('authority', 'name code')
      .populate('role', 'title code')
      .populate('employee', 'fullName employeeCode')
      .populate('delegatedBy', 'fullName')
      .sort({ effectiveFrom: -1 });
    res.json({ success: true, data: assignments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { authority, assigneeType, role, employee, departmentHead, effectiveFrom, expiryDate, justificationNote } = req.body;
    if (!authority || !assigneeType || !effectiveFrom) {
      return res.status(400).json({ success: false, message: 'Authority, assigneeType, and effectiveFrom are required' });
    }
    const auth = await Authority.findOne({ _id: authority, is_deleted: { $ne: true } });
    if (!auth) return res.status(404).json({ success: false, message: 'Authority not found' });
    const assn = await AuthorityAssignment.create({
      authority,
      assigneeType,
      role: assigneeType === 'Role' ? role : undefined,
      employee: assigneeType === 'Employee' ? employee : undefined,
      departmentHead: assigneeType === 'Department Head' || assigneeType === 'Acting Head' ? departmentHead : undefined,
      effectiveFrom: new Date(effectiveFrom),
      expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      delegatedBy: req.userId,
      justificationNote: justificationNote || ''
    });
    await logAudit(req, 'AuthorityAssignment', assn._id, 'CREATE', { authority, assigneeType });
    res.status(201).json({ success: true, data: await assn.populate(['authority', 'role', 'employee', 'delegatedBy']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const assn = await AuthorityAssignment.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!assn) return res.status(404).json({ success: false, message: 'Not found' });
    const { effectiveFrom, expiryDate, justificationNote, isActive } = req.body;
    if (effectiveFrom) assn.effectiveFrom = new Date(effectiveFrom);
    if (expiryDate !== undefined) assn.expiryDate = expiryDate ? new Date(expiryDate) : null;
    if (justificationNote !== undefined) assn.justificationNote = justificationNote;
    if (typeof isActive === 'boolean') assn.isActive = isActive;
    await assn.save();
    await logAudit(req, 'AuthorityAssignment', assn._id, 'UPDATE', req.body);
    res.json({ success: true, data: await assn.populate(['authority', 'role', 'employee', 'delegatedBy']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const assn = await AuthorityAssignment.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!assn) return res.status(404).json({ success: false, message: 'Not found' });
    assn.is_deleted = true;
    assn.deletedAt = new Date();
    assn.deletedBy = req.userId;
    await assn.save();
    await logAudit(req, 'AuthorityAssignment', assn._id, 'SOFT_DELETE', {});
    res.json({ success: true, message: 'Soft deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
