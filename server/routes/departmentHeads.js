const express = require('express');
const router = express.Router();
const DepartmentHead = require('../models/DepartmentHead');
const Employee = require('../models/Employee');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const { department } = req.query;
    const q = { is_deleted: { $ne: true } };
    if (department) q.department = department;
    const heads = await DepartmentHead.find(q)
      .populate('department', 'name code')
      .populate('employee', 'fullName employeeCode')
      .populate('reportingTo', 'name')
      .sort({ effectiveFrom: -1 });
    res.json({ success: true, data: heads });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { department, employee, effectiveFrom, tenureEnd, isActingHead, reportingTo } = req.body;
    if (!department || !employee || !effectiveFrom) {
      return res.status(400).json({ success: false, message: 'Department, employee, and effectiveFrom are required' });
    }
    const emp = await Employee.findOne({ _id: employee, is_deleted: { $ne: true } });
    if (!emp) return res.status(404).json({ success: false, message: 'Employee not found' });
    const head = await DepartmentHead.create({
      department,
      employee,
      effectiveFrom: new Date(effectiveFrom),
      tenureEnd: tenureEnd ? new Date(tenureEnd) : undefined,
      isActingHead: !!isActingHead,
      reportingTo: reportingTo || undefined
    });
    await logAudit(req, 'DepartmentHead', head._id, 'CREATE', { department, employee, effectiveFrom });
    res.status(201).json({ success: true, data: await head.populate(['department', 'employee', 'reportingTo']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const head = await DepartmentHead.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!head) return res.status(404).json({ success: false, message: 'Not found' });
    const { effectiveFrom, tenureEnd, isActingHead, reportingTo, isActive } = req.body;
    if (effectiveFrom) head.effectiveFrom = new Date(effectiveFrom);
    if (tenureEnd !== undefined) head.tenureEnd = tenureEnd ? new Date(tenureEnd) : null;
    if (typeof isActingHead === 'boolean') head.isActingHead = isActingHead;
    if (reportingTo !== undefined) head.reportingTo = reportingTo;
    if (typeof isActive === 'boolean') head.isActive = isActive;
    await head.save();
    await logAudit(req, 'DepartmentHead', head._id, 'UPDATE', req.body);
    res.json({ success: true, data: await head.populate(['department', 'employee', 'reportingTo']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const head = await DepartmentHead.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!head) return res.status(404).json({ success: false, message: 'Not found' });
    head.is_deleted = true;
    head.deletedAt = new Date();
    head.deletedBy = req.userId;
    await head.save();
    await logAudit(req, 'DepartmentHead', head._id, 'SOFT_DELETE', {});
    res.json({ success: true, message: 'Soft deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
