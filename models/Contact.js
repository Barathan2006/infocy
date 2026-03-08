const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        maxlength: [80, 'Name must be at most 80 characters']
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: [120, 'Email must be at most 120 characters'],
        default: ''
    },
    phone: {
        type: String,
        trim: true,
        maxlength: [20, 'Phone must be at most 20 characters'],
        default: ''
    },
    company: {
        type: String,
        trim: true,
        maxlength: [80, 'Company must be at most 80 characters'],
        default: ''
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

module.exports = mongoose.model('Contact', contactSchema);
