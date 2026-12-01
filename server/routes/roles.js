const express = require('express');
const router = express.Router();
const Role = require('../models/Role');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const { department, status } = req.query;
    const q = { is_deleted: { $ne: true } };
    if (department) q.department = department;
    if (status) q.status = status;
    const roles = await Role.find(q)
      .populate('department', 'name code')
      .populate('reportsTo', 'title code')
      .sort({ code: 1 });
    res.json({ success: true, data: roles });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const body = req.body;
    if (!body.title?.trim()) return res.status(400).json({ success: false, message: 'Role title is required' });
    if (!body.department) return res.status(400).json({ success: false, message: 'Department is required' });
    if (!body.roleLevel) return res.status(400).json({ success: false, message: 'Role level is required' });
    const role = await Role.create({
      title: body.title.trim(),
      roleLevel: body.roleLevel,
      department: body.department,
      reportsTo: body.reportsTo || undefined,
      employmentType: body.employmentType || 'Permanent',
      roleSummary: body.roleSummary || '',
      keyResponsibilities: Array.isArray(body.keyResponsibilities) ? body.keyResponsibilities : (body.keyResponsibilities ? [body.keyResponsibilities] : []),
      keyDeliverables: body.keyDeliverables || '',
      decisionAuthority: body.decisionAuthority || 'Operational',
      minimumEducation: body.minimumEducation || '',
      preferredEducation: body.preferredEducation || '',
      certificationsRequired: body.certificationsRequired || '',
      minimumExperienceYears: body.minimumExperienceYears || 0,
      technicalSkills: Array.isArray(body.technicalSkills) ? body.technicalSkills : (body.technicalSkills ? body.technicalSkills.split(',').map(s => s.trim()).filter(Boolean) : []),
      softSkills: Array.isArray(body.softSkills) ? body.softSkills : (body.softSkills ? body.softSkills.split(',').map(s => s.trim()).filter(Boolean) : []),
      linkedKpis: Array.isArray(body.linkedKpis) ? body.linkedKpis : [],
      evaluationFrequency: body.evaluationFrequency || 'Annual',
      accessLevel: body.accessLevel || 'Read',
      moduleAccess: Array.isArray(body.moduleAccess) ? body.moduleAccess : [],
      status: body.status || 'Active'
    });
    await logAudit(req, 'Role', role._id, 'CREATE', { title: role.title });
    res.status(201).json({ success: true, data: await role.populate(['department', 'reportsTo']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const role = await Role.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!role) return res.status(404).json({ success: false, message: 'Not found' });
    const body = req.body;
    const updates = ['title', 'roleLevel', 'department', 'reportsTo', 'employmentType', 'roleSummary', 'keyDeliverables', 'decisionAuthority',
      'minimumEducation', 'preferredEducation', 'certificationsRequired', 'minimumExperienceYears', 'evaluationFrequency', 'accessLevel', 'status'];
    updates.forEach(f => { if (body[f] !== undefined) role[f] = body[f]; });
    if (body.keyResponsibilities) role.keyResponsibilities = Array.isArray(body.keyResponsibilities) ? body.keyResponsibilities : [body.keyResponsibilities];
    if (body.technicalSkills) role.technicalSkills = Array.isArray(body.technicalSkills) ? body.technicalSkills : String(body.technicalSkills).split(',').map(s => s.trim()).filter(Boolean);
    if (body.softSkills) role.softSkills = Array.isArray(body.softSkills) ? body.softSkills : String(body.softSkills).split(',').map(s => s.trim()).filter(Boolean);
    if (body.moduleAccess) role.moduleAccess = Array.isArray(body.moduleAccess) ? body.moduleAccess : [];
    await role.save();
    await logAudit(req, 'Role', role._id, 'UPDATE', body);
    res.json({ success: true, data: await role.populate(['department', 'reportsTo']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const role = await Role.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!role) return res.status(404).json({ success: false, message: 'Not found' });
    role.is_deleted = true;
    role.deletedAt = new Date();
    role.deletedBy = req.userId;
    await role.save();
    await logAudit(req, 'Role', role._id, 'SOFT_DELETE', { title: role.title });
    res.json({ success: true, message: 'Soft deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
