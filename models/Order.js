const mongoose = require('mongoose')

const orderSchema = new mongoose.Schema({
    date: {
        type: Date,
        default: Date.now
    },
    items: [{
        item_name: {
            type: String,
            required: true
        },
        expire_date: {
            type: Date,
            required: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 0
        }
    }]
})

const Order = mongoose.model('Order', orderSchema, 'Order')
module.exports = Order