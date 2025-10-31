const mongoose = require('mongoose')

const itemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    min_stock_level: {
        type: Number,
        default: 10,
        min: 0
    },
    batches: [{
        batch_number: {
            type: String,
            required: false
        },
        added_date: {
            type: Date,
            default: Date.now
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
        supplier: {
            type: String,
            required: true
        },
        input_transaction_id: {
            type: String,
            required: true
        }
    }],
    total_quantity: {
        type: Number,
        default: 0,
        min: 0
    },
    analysis_types: [{
        type: String
    }],
    location: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'discontinued'],
        default: 'active'
    }
}, {
    timestamps: true
})

// Calculate total quantity whenever batches are modified
itemSchema.pre('save', function(next) {
    this.total_quantity = this.batches.reduce((total, batch) => total + batch.quantity, 0);
    next();
});

// Method to get batches expiring soon
itemSchema.methods.getExpiringBatches = function(days = 30) {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    
    return this.batches.filter(batch => 
        batch.expire_date <= expiryDate && batch.quantity > 0
    );
};

// Method to check if stock is low
itemSchema.methods.isLowStock = function() {
    return this.total_quantity <= this.min_stock_level;
};

// Method to get available batches for output
itemSchema.methods.getAvailableBatches = function() {
    return this.batches.filter(batch => batch.quantity > 0);
};

const Item = mongoose.model('Item', itemSchema, 'Item')
module.exports = Item