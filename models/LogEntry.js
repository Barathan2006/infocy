const mongoose = require('mongoose');

const logEntrySchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Title is required'],
        trim: true,
        maxlength: [120, 'Title must be at most 120 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [1000, 'Description must be at most 1000 characters'],
        default: ''
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: {
            values: ['fire', 'medical', 'theft', 'accident', 'alert', 'other'],
            message: '{VALUE} is not a valid category'
        }
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('LogEntry', logEntrySchema);
