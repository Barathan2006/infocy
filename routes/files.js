const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const FileModel = require('../models/File');

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
        const ext = path.extname(file.originalname);
        cb(null, unique + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
        // Allow common file types
        const allowed = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'text/plain',
            'text/csv',
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
            'application/zip',
            'application/x-zip-compressed',
            'application/json'
        ];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('File type not allowed'), false);
        }
    }
});

// Auth middleware
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
    }
    next();
}

// GET /api/files — list user's files
router.get('/', requireAuth, async (req, res) => {
    try {
        const files = await FileModel.find({ userId: req.session.userId })
            .sort({ createdAt: -1 })
            .lean();
        res.json({ files });
    } catch (err) {
        console.error('Fetch files error:', err);
        res.status(500).json({ error: 'Failed to fetch files' });
    }
});

// POST /api/files — upload file (max 2MB)
router.post('/', requireAuth, (req, res) => {
    upload.single('file')(req, res, async (err) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ error: 'File must be under 2 MB' });
            }
            return res.status(400).json({ error: err.message || 'Upload failed' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No file provided' });
        }

        try {
            const file = new FileModel({
                originalName: req.file.originalname,
                storedName: req.file.filename,
                mimeType: req.file.mimetype,
                size: req.file.size,
                userId: req.session.userId
            });

            await file.save();
            res.status(201).json({ file });
        } catch (saveErr) {
            console.error('Save file error:', saveErr);
            // Clean up uploaded file
            fs.unlink(req.file.path, () => { });
            res.status(500).json({ error: 'Failed to save file record' });
        }
    });
});

// GET /api/files/download/:id — download file
router.get('/download/:id', requireAuth, async (req, res) => {
    try {
        const file = await FileModel.findOne({
            _id: req.params.id,
            userId: req.session.userId
        });
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }
        const filePath = path.join(uploadsDir, file.storedName);
        res.download(filePath, file.originalName);
    } catch (err) {
        console.error('Download file error:', err);
        res.status(500).json({ error: 'Failed to download file' });
    }
});

// DELETE /api/files/:id
router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const file = await FileModel.findOneAndDelete({
            _id: req.params.id,
            userId: req.session.userId
        });
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }
        // Delete physical file
        const filePath = path.join(uploadsDir, file.storedName);
        fs.unlink(filePath, () => { });
        res.json({ message: 'File deleted' });
    } catch (err) {
        console.error('Delete file error:', err);
        res.status(500).json({ error: 'Failed to delete file' });
    }
});

module.exports = router;
