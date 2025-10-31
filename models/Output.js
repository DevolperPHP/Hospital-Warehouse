const mongoose = require('mongoose')

const outputSchema = new mongoose.Schema({
    transactionId: {
        type: String,
        required: false,
        unique: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    recipient: {
        type: String,
        required: true
    },
    items: [{
        item_name: {
            type: String,
            required: true
        },
        expire_date: {
            type: Date,
            required: false
        },
        quantity: {
            type: Number,
            required: true,
            min: 0
        },
        batch_number: {
            type: String,
            required: true
        }
    }],
    total_items: {
        type: Number,
        required: true,
        min: 0
    },
    notes: {
        type: String
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'cancelled'],
        default: 'pending'
    }
}, {
    timestamps: true
})

// Generate transaction ID before saving
outputSchema.pre('save', async function(next) {
    if (!this.transactionId) {
        let isUnique = false;
        let transactionId;
        
        // Keep generating until we find a unique ID
        while (!isUnique) {
            // Generate random 8-12 digit number
            const length = Math.floor(Math.random() * 5) + 8; // Random length between 8-12
            const min = Math.pow(10, length - 1);
            const max = Math.pow(10, length) - 1;
            transactionId = Math.floor(Math.random() * (max - min + 1)) + min;
            
            // Check if this ID already exists
            const existing = await this.constructor.findOne({ transactionId: transactionId.toString() });
            if (!existing) {
                isUnique = true;
            }
        }
        
        this.transactionId = transactionId.toString();
        console.log('Generated transactionId:', this.transactionId);
    }
    next();
});

const Output = mongoose.model('Output', outputSchema, 'Output')
module.exports = Output