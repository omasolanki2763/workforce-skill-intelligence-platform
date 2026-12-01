const express = require('express');
const router = express.Router();
const { adminMiddleware } = require('../middleware/auth');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Advertisement = require('../models/Advertisement');
const FitnessTfidf = require('../models/FitnessTfidf');
const FinalMerit = require('../models/FinalMerit');

// GET /api/dashboard/summary
router.get('/summary', adminMiddleware, async (req, res) => {
  try {
    const [
      totalUsers,
      totalEmployees,
      assessedEmployees,
      activeAds,
      meritsCount,
      tfidfCount
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Employee.countDocuments({ is_deleted: false }),
      Employee.countDocuments({ is_deleted: false, 'skills.0': { $exists: true } }),
      Advertisement.countDocuments({ isActive: true }),
      FinalMerit.countDocuments({}),
      FitnessTfidf.countDocuments({})
    ]);

    // Avg fitness score (if available)
    let avgFitnessScore = 0;
    try {
      const fitnessAgg = await FitnessTfidf.aggregate([
        { $unwind: '$fitnessByJob' },
        { $group: { _id: null, avg: { $avg: '$fitnessByJob.fitnessScore' } } }
      ]);
      avgFitnessScore = fitnessAgg[0]?.avg ? Math.round(fitnessAgg[0].avg * 100) / 100 : 0;
    } catch (_) {}

    // Avg readiness
    let avgReadiness = 0;
    try {
      const readinessAgg = await Employee.aggregate([
        { $match: { is_deleted: false, 'skills.0': { $exists: true } } },
        { $unwind: '$skills' },
        { $group: { _id: null, avg: { $avg: '$skills.proficiencyLevel' } } }
      ]);
      avgReadiness = readinessAgg[0]?.avg ? Math.round(readinessAgg[0].avg * 10) / 10 : 0;
    } catch (_) {}

    res.json({
      success: true,
      data: {
        users: { total: totalUsers },
        employees: {
          total: totalEmployees,
          assessed: assessedEmployees,
          assessmentRate: totalEmployees > 0
            ? Math.round((assessedEmployees / totalEmployees) * 100)
            : 0
        },
        fitness: {
          resumesProcessed: tfidfCount,
          avgFitnessScore,
          meritsGenerated: meritsCount
        },
        skillGap: {
          employeesAssessed: assessedEmployees,
          avgReadiness
        },
        recruitment: {
          activeAdvertisements: activeAds
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
