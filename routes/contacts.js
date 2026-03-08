const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');

const MAX_CONTACTS = 10;

// Auth middleware
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
    }
    next();
}

// GET /api/contacts — list user's contacts
router.get('/', requireAuth, async (req, res) => {
    try {
        const contacts = await Contact.find({ userId: req.session.userId })
            .sort({ createdAt: -1 })
            .lean();
        res.json({ contacts, limit: MAX_CONTACTS });
    } catch (err) {
        console.error('Fetch contacts error:', err);
        res.status(500).json({ error: 'Failed to fetch contacts' });
    }
});

// POST /api/contacts — create contact (max 10)
router.post('/', requireAuth, async (req, res) => {
    try {
        const count = await Contact.countDocuments({ userId: req.session.userId });
        if (count >= MAX_CONTACTS) {
            return res.status(400).json({ error: `Contact limit reached (${MAX_CONTACTS} max)` });
        }

        const { name, email, phone, company } = req.body;
        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const contact = new Contact({
            name: name.trim(),
            email: (email || '').trim(),
            phone: (phone || '').trim(),
            company: (company || '').trim(),
            userId: req.session.userId
        });

        await contact.save();
        res.status(201).json({ contact });
    } catch (err) {
        console.error('Create contact error:', err);
        if (err.name === 'ValidationError') {
            const msg = Object.values(err.errors).map(e => e.message).join(', ');
            return res.status(400).json({ error: msg });
        }
        res.status(500).json({ error: 'Failed to create contact' });
    }
});

// PUT /api/contacts/:id — update contact
router.put('/:id', requireAuth, async (req, res) => {
    try {
        const { name, email, phone, company } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const contact = await Contact.findOneAndUpdate(
            { _id: req.params.id, userId: req.session.userId },
            {
                name: name.trim(),
                email: (email || '').trim(),
                phone: (phone || '').trim(),
                company: (company || '').trim()
            },
            { new: true, runValidators: true }
        );

        if (!contact) {
            return res.status(404).json({ error: 'Contact not found' });
        }
        res.json({ contact });
    } catch (err) {
        console.error('Update contact error:', err);
        if (err.name === 'ValidationError') {
            const msg = Object.values(err.errors).map(e => e.message).join(', ');
            return res.status(400).json({ error: msg });
        }
        res.status(500).json({ error: 'Failed to update contact' });
    }
});

// DELETE /api/contacts/:id
router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const contact = await Contact.findOneAndDelete({
            _id: req.params.id,
            userId: req.session.userId
        });
        if (!contact) {
            return res.status(404).json({ error: 'Contact not found' });
        }
        res.json({ message: 'Contact deleted' });
    } catch (err) {
        console.error('Delete contact error:', err);
        res.status(500).json({ error: 'Failed to delete contact' });
    }
});

module.exports = router;
