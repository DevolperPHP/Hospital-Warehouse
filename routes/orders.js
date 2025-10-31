const express = require('express')
const router = express.Router()
const Order = require('../models/Order')
const Item = require('../models/Item')

// Get all orders (sales page)
router.get('/', async (req, res) => {
    try {
        const orders = await Order.find().sort({ date: -1 })
        res.render('orders/index', { orders })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show form to create new order
router.get('/new', async (req, res) => {
    try {
        const items = await Item.find()
        res.render('orders/new', { items })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Create new order
router.post('/', async (req, res) => {
    try {
        const { date } = req.body
        const orderItems = []
        
        // Handle form data for items
        const itemNames = req.body['items[item_name]']
        const expireDates = req.body['items[expire_date]']
        const quantities = req.body['items[quantity]']
        
        if (Array.isArray(itemNames)) {
            for (let i = 0; i < itemNames.length; i++) {
                if (itemNames[i]) {
                    orderItems.push({
                        item_name: itemNames[i],
                        expire_date: expireDates[i],
                        quantity: quantities[i]
                    })
                }
            }
        } else if (itemNames) {
            orderItems.push({
                item_name: itemNames,
                expire_date: expireDates,
                quantity: quantities
            })
        }
        
        const newOrder = new Order({
            date,
            items: orderItems
        })
        
        await newOrder.save()
        res.redirect('/orders')
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show order details
router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
        if (!order) {
            return res.status(404).send('Order not found')
        }
        res.render('orders/show', { order })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

module.exports = router