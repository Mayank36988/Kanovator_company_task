const express = require('express');
const ImportLog = require('../models/ImportLog');
const { runImportForFeed } = require('../cron/importCron');

const router = express.Router();

// GET /api/import-logs?page=&limit=
router.get('/', async (req, res) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      ImportLog.find().sort({ startedAt: -1 }).skip(skip).limit(limit).lean(),
      ImportLog.countDocuments(),
    ]);

    res.json({
      data: items,
      pagination: {
        page,
        limit,
        total,
      },
    });
  } catch (err) {
    console.error('Failed to list import logs', err.message);
    res.status(500).json({ message: 'Failed to list import logs' });
  }
});

// GET /api/import-logs/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const log = await ImportLog.findById(id).lean();
    if (!log) return res.status(404).json({ message: 'Import log not found' });
    res.json(log);
  } catch (err) {
    console.error('Failed to get import log', err.message);
    res.status(500).json({ message: 'Failed to get import log' });
  }
});

// POST /api/import-logs/run  { feedUrl?: string }
router.post('/run', async (req, res) => {
  try {
    const { feedUrl } = req.body || {};
    if (!feedUrl) {
      return res.status(400).json({ message: 'feedUrl is required for manual run in this simple implementation' });
    }
    runImportForFeed(feedUrl);
    res.status(202).json({ message: 'Import started', feedUrl });
  } catch (err) {
    console.error('Failed to start manual import', err.message);
    res.status(500).json({ message: 'Failed to start manual import' });
  }
});

module.exports = router;
