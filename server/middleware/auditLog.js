const AuditLog = require('../models/AuditLog');

const ACTION_MAP = { DELETE: 'SOFT_DELETE', CREATE: 'CREATE', UPDATE: 'UPDATE' };

/**
 * Log an audit event to the AuditLog collection.
 * @param {Request} req - Express request (for userId + IP)
 * @param {string} entity - Collection/model name being changed
 * @param {ObjectId} entityId - Document _id
 * @param {string} action - CREATE | UPDATE | DELETE | RESTORE
 * @param {object} [changes] - Key fields changed (omit sensitive data)
 */
const logAudit = async (req, entity, entityId, action, changes = {}) => {
  try {
    await AuditLog.create({
      entity,
      entityId,
      action: ACTION_MAP[action] || action,
      changes,
      performedBy: req.userId || req.user?._id,
      performedByName: req.user?.fullName || req.user?.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  } catch {
    // Audit failures must never crash the main request
  }
};

module.exports = { logAudit };
