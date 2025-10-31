const express = require('express')
const router = express.Router()
const Item = require('../models/Item')
const Input = require('../models/Input')
const Output = require('../models/Output')

// Home page - Dashboard
router.get('/', async (req, res) => {
    try {
        const itemCount = await Item.countDocuments()
        const inputCount = await Input.countDocuments()
        const outputCount = await Output.countDocuments()
        const recentItems = await Item.find().limit(5)
        const recentInputs = await Input.find().sort({ date: -1 }).limit(5)
        const recentOutputs = await Output.find().sort({ date: -1 }).limit(5)
        
        // Get today's counts
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)
        
        const todayInputs = await Input.countDocuments({
            date: { $gte: today, $lt: tomorrow }
        })
        const todayOutputs = await Output.countDocuments({
            date: { $gte: today, $lt: tomorrow }
        })
        
        // Get items expiring soon (within 30 days)
        const thirtyDaysFromNow = new Date()
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
        
        const expiringItems = await Item.find({
            'batches.expire_date': { $lte: thirtyDaysFromNow }
        })
        
        res.render('index', {
            currentPage: 'home',
            title: 'لوحة تحكم المستودعات',
            itemCount,
            inputCount,
            outputCount,
            todayInputs,
            todayOutputs,
            expiringItems: expiringItems.length,
            recentItems,
            recentInputs,
            recentOutputs
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

module.exports = router