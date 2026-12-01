const express = require('express');
const router = express.Router();
const { adminMiddleware, authMiddleware } = require('../middleware/auth');
const RolePermission = require('../models/RolePermission');
const EmployeePermissionOverride = require('../models/EmployeePermissionOverride');
const AuthorityDelegation = require('../models/AuthorityDelegation');
const AccessAuditLog = require('../models/AccessAuditLog');
const AccessScope = require('../models/AccessScope');
const PermissionChangeHistory = require('../models/PermissionChangeHistory');

// A helper to log access changes
async function logAccessChange(userId, actionType, entityType, entityId, oldValue, newValue, req) {
  try {
    await AccessAuditLog.create({
      userId,
      actionType,
      entityType,
      entityId,
      oldValue,
      newValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
  } catch (err) {
    console.error('Audit Log Error:', err);
  }
}

// ----------------------------------------------------
// SECTION A: ROLE PERMISSIONS (RBAC)
// ----------------------------------------------------

// Get all permissions for a specific role
router.get('/roles/:roleId', authMiddleware, async (req, res) => {
  try {
    const permissions = await RolePermission.find({ role: req.params.roleId, is_deleted: false });
    res.json({ success: true, data: permissions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Create/Update role permission
router.post('/roles/:roleId', adminMiddleware, async (req, res) => {
  try {
    const { module, permissions, advancedControls } = req.body;
    
    let existing = await RolePermission.findOne({ role: req.params.roleId, module, is_deleted: false });
    
    if (existing) {
      const oldVal = existing.toObject();
      existing.permissions = { ...existing.permissions, ...permissions };
      existing.advancedControls = { ...existing.advancedControls, ...advancedControls };
      await existing.save();

      await PermissionChangeHistory.create({
        entityType: 'Role',
        entityId: req.params.roleId,
        changedBy: req.user._id,
        changeSummary: `Updated permissions for module ${module}`,
        previousPermissions: oldVal,
        newPermissions: existing.toObject()
      });

      await logAccessChange(req.user._id, 'UPDATE_ROLE_PERMISSION', 'RolePermission', existing._id, oldVal, existing.toObject(), req);

      return res.json({ success: true, data: existing });
    } else {
      const newPerm = new RolePermission({
        role: req.params.roleId,
        module,
        permissions,
        advancedControls
      });
      await newPerm.save();

      await PermissionChangeHistory.create({
        entityType: 'Role',
        entityId: req.params.roleId,
        changedBy: req.user._id,
        changeSummary: `Created permissions for module ${module}`,
        newPermissions: newPerm.toObject()
      });

      await logAccessChange(req.user._id, 'CREATE_ROLE_PERMISSION', 'RolePermission', newPerm._id, null, newPerm.toObject(), req);

      return res.status(201).json({ success: true, data: newPerm });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ----------------------------------------------------
// SECTION B: EMPLOYEE PERMISSION OVERRIDES
// ----------------------------------------------------

router.get('/overrides/:employeeId?', adminMiddleware, async (req, res) => {
  try {
    const query = { is_deleted: false };
    if (req.params.employeeId) query.employee = req.params.employeeId;
    const overrides = await EmployeePermissionOverride.find(query).populate('employee role department');
    res.json({ success: true, data: overrides });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/overrides', adminMiddleware, async (req, res) => {
  try {
    const override = new EmployeePermissionOverride(req.body);
    await override.save();

    await PermissionChangeHistory.create({
      entityType: 'Employee',
      entityId: override.employee,
      changedBy: req.user._id,
      changeSummary: `Added override: ${override.overrideType} for module ${override.module}`,
      newPermissions: override.toObject()
    });

    await logAccessChange(req.user._id, 'CREATE_EMPLOYEE_OVERRIDE', 'EmployeePermissionOverride', override._id, null, override.toObject(), req);

    res.status(201).json({ success: true, data: override });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/overrides/:id', adminMiddleware, async (req, res) => {
  try {
    const override = await EmployeePermissionOverride.findById(req.params.id);
    if (!override) return res.status(404).json({ success: false, message: 'Not found' });
    
    const oldVal = override.toObject();
    override.is_deleted = true;
    override.deletedAt = new Date();
    override.deletedBy = req.user._id;
    await override.save();

    await logAccessChange(req.user._id, 'DELETE_EMPLOYEE_OVERRIDE', 'EmployeePermissionOverride', override._id, oldVal, override.toObject(), req);

    res.json({ success: true, message: 'Soft deleted override' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ----------------------------------------------------
// SECTION C: DELEGATION
// ----------------------------------------------------

router.get('/delegations', authMiddleware, async (req, res) => {
  try {
    // Admins see all, regular users see where they are delegator or delegatedTo
    let query = { is_deleted: false };
    if (req.user.role !== 'admin') {
      // Need way to map User to Employee for now simplistic:
      // In reality we should find Employee doc for req.user._id
      // Assuming handled in a complete system
    }
    const delegations = await AuthorityDelegation.find(query).populate('delegatedBy delegatedTo');
    res.json({ success: true, data: delegations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/delegations', authMiddleware, async (req, res) => {
  try {
    const delegation = new AuthorityDelegation({ ...req.body, status: 'Active' });
    await delegation.save();

    await logAccessChange(req.user._id, 'CREATE_DELEGATION', 'AuthorityDelegation', delegation._id, null, delegation.toObject(), req);

    res.status(201).json({ success: true, data: delegation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------------------------------------------
// SECTION D: COMPLIANCE & DASHBOARD
// ----------------------------------------------------

router.get('/dashboard', adminMiddleware, async (req, res) => {
  try {
    const totalDelegations = await AuthorityDelegation.countDocuments({ is_deleted: false, status: 'Active' });
    const suspendedDelegations = await AuthorityDelegation.countDocuments({ is_deleted: false, status: 'Suspended' });
    const activeOverrides = await EmployeePermissionOverride.countDocuments({ is_deleted: false, status: 'Active' });

    // Expiring soon (next 7 days)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const expiringOverrides = await EmployeePermissionOverride.countDocuments({
      is_deleted: false,
      status: 'Active',
      expiryDate: { $lte: nextWeek }
    });

    res.json({
      success: true,
      data: {
        totalDelegations,
        suspendedDelegations,
        activeOverrides,
        expiringOverrides
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------------------------------------------
// SECTION E: LOGS
// ----------------------------------------------------

router.get('/audit-logs', adminMiddleware, async (req, res) => {
  try {
    const logs = await AccessAuditLog.find({ is_deleted: false }).sort({ timestamp: -1 }).limit(100);
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
