const express = require('express');
const router = express.Router();
const LogEntry = require('../models/LogEntry');

// ─── Auth middleware ────────────────────────────────────────
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
    }
    next();
}

// GET /api/entries — list user's SOS logs (newest first)
router.get('/', requireAuth, async (req, res) => {
    try {
        const entries = await LogEntry.find({ userId: req.session.userId })
            .sort({ createdAt: -1 })
            .lean();
        res.json({ entries });
    } catch (err) {
        console.error('Fetch entries error:', err);
        res.status(500).json({ error: 'Failed to fetch entries' });
    }
});

// POST /api/entries — create new SOS log
router.post('/', requireAuth, async (req, res) => {
    try {
        const { title, description, category } = req.body;

        if (!title || !category) {
            return res.status(400).json({ error: 'Title and category are required' });
        }

        const entry = new LogEntry({
            title: title.trim(),
            description: (description || '').trim(),
            category,
            userId: req.session.userId
        });

        await entry.save();
        res.status(201).json({ entry });
    } catch (err) {
        console.error('Create entry error:', err);
        if (err.name === 'ValidationError') {
            const msg = Object.values(err.errors).map(e => e.message).join(', ');
            return res.status(400).json({ error: msg });
        }
        res.status(500).json({ error: 'Failed to create entry' });
    }
});

// DELETE /api/entries/:id — remove SOS log
router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const entry = await LogEntry.findOneAndDelete({
            _id: req.params.id,
            userId: req.session.userId
        });

        if (!entry) {
            return res.status(404).json({ error: 'Entry not found' });
        }

        res.json({ message: 'Entry deleted' });
    } catch (err) {
        console.error('Delete entry error:', err);
        res.status(500).json({ error: 'Failed to delete entry' });
    }
});

module.exports = router;
