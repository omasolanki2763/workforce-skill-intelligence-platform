/**
 * GET /api/progress/:jobId
 * Server-Sent Events stream for job progress updates.
 * Client: const es = new EventSource(`/api/progress/${jobId}`);
 */
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const jobProgress = require('../services/jobProgress');

router.get('/:jobId', authMiddleware, (req, res) => {
  const { jobId } = req.params;

  if (!jobProgress.get(jobId)) {
    return res.status(404).json({ success: false, message: 'Job not found' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable nginx buffering
  res.flushHeaders();

  const unsub = jobProgress.subscribe(jobId, res);

  req.on('close', () => {
    unsub();
    res.end();
  });
});

module.exports = router;
