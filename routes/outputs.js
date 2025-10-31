const express = require('express')
const router = express.Router()
const Output = require('../models/Output')
const Item = require('../models/Item')

// Get all outputs
router.get('/', async (req, res) => {
    try {
        const outputs = await Output.find().sort({ date: -1 })
        res.render('outputs/index', {
            outputs,
            title: 'المخرجات',
            currentPage: 'outputs',
            searchQuery: ''
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Search outputs
router.get('/search', async (req, res) => {
    try {
        const { query } = req.query
        let searchCriteria = {}
        
        if (query) {
            searchCriteria = {
                $or: [
                    { transactionId: { $regex: query, $options: 'i' } },
                    { recipient: { $regex: query, $options: 'i' } },
                    { 'items.item_name': { $regex: query, $options: 'i' } }
                ]
            }
        }
        
        const outputs = await Output.find(searchCriteria).sort({ date: -1 })
        res.render('outputs/index', {
            outputs,
            title: 'بحث في المخرجات',
            currentPage: 'outputs',
            searchQuery: query
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show form to create new output
router.get('/new', async (req, res) => {
    try {
        const items = await Item.find({ status: 'active' })
        res.render('outputs/new', {
            items,
            title: 'إنشاء مخرج جديد',
            currentPage: 'outputs'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// API endpoint to get item batches
router.get('/api/item-batches/:itemName', async (req, res) => {
    try {
        const { itemName } = req.params
        const item = await Item.findOne({ name: itemName })
        
        if (!item) {
            return res.json([])
        }
        
        const availableBatches = item.getAvailableBatches()
        res.json(availableBatches)
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Server Error' })
    }
})

// Get output by ID
router.get('/:id', async (req, res) => {
    try {
        const output = await Output.findById(req.params.id)
        if (!output) {
            return res.status(404).send('Output not found')
        }
        res.render('outputs/show', {
            output,
            title: `تفاصيل المخرج ${output.transactionId}`,
            currentPage: 'outputs'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Create new output
router.post('/', async (req, res) => {
    try {
        const { recipient, items, notes } = req.body
        
        // Handle items from form data - it could be a string or an array
        let parsedItems = [];
        if (typeof items === 'string') {
            // If it's a string, try to parse it as JSON
            try {
                parsedItems = JSON.parse(items)
            } catch (e) {
                // If parsing fails, it might be malformed
                console.error('Error parsing items:', e)
                return res.status(400).send('Invalid items data format')
            }
        } else if (Array.isArray(items)) {
            // If it's already an array, use it directly
            parsedItems = items
        } else if (req.body.item_name && Array.isArray(req.body.item_name)) {
            // If items are sent as separate arrays (from form submission)
            const itemNames = req.body.item_name
            const batchNumbers = req.body.batch_number
            const quantities = req.body.quantity
            const expireDates = req.body.item_expire_date
            
            // Combine the arrays into objects
            for (let i = 0; i < itemNames.length; i++) {
                if (itemNames[i] && batchNumbers[i] && quantities[i]) {
                    parsedItems.push({
                        item_name: itemNames[i],
                        batch_number: batchNumbers[i],
                        quantity: parseInt(quantities[i]),
                        expire_date: expireDates[i]
                    })
                }
            }
        }
        
        // Convert expire_date strings to Date objects and calculate total items
        const processedItems = parsedItems.map(item => {
            let expireDate = null;
            if (item.expire_date) {
                if (item.expire_date.includes('T')) {
                    // ISO format date
                    expireDate = new Date(item.expire_date);
                } else {
                    // Try to parse localized date format
                    expireDate = new Date(item.expire_date);
                }
            }
            return {
                ...item,
                expire_date: expireDate
            }
        })
        
        const total_items = processedItems.reduce((total, item) => {
            return total + item.quantity
        }, 0)
        
        // Let the model generate the transaction ID
        const output = new Output({
            recipient,
            items: processedItems,
            total_items,
            notes
        })
        
        await output.save()
        
        // Update item inventory (reduce quantities)
        for (const itemData of parsedItems) {
            const item = await Item.findOne({ name: itemData.item_name })
            if (item) {
                // Handle case where batch_number is "null" string or null/undefined
                const batchNumber = (itemData.batch_number === "null" || !itemData.batch_number) ? null : itemData.batch_number;
                
                // Find the batch to reduce from
                let batch;
                if (batchNumber === null) {
                    // If no batch number specified, find any batch with sufficient quantity
                    batch = item.batches.find(b => b.quantity >= itemData.quantity);
                } else {
                    // If batch number is specified, find that specific batch
                    batch = item.batches.find(b => b.batch_number === batchNumber);
                }
                
                if (batch && batch.quantity >= itemData.quantity) {
                    batch.quantity -= itemData.quantity
                } else {
                    throw new Error(`الكمية المطلوبة غير متوفرة للصنف ${itemData.item_name}`)
                }
                await item.save()
            }
        }
        
        res.redirect(`/outputs/${output._id}`)
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error: ' + err.message)
    }
})

// Update output status
router.put('/:id/status', async (req, res) => {
    try {
        const { status } = req.body
        const output = await Output.findById(req.params.id)
        
        if (!output) {
            return res.status(404).send('Output not found')
        }
        
        output.status = status
        await output.save()
        
        res.redirect(`/outputs/${output._id}`)
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Delete output
router.delete('/:id', async (req, res) => {
    try {
        const output = await Output.findById(req.params.id)
        if (!output) {
            return res.status(404).send('Output not found')
        }
        
        // Restore quantities to items if output is pending
        if (output.status === 'pending') {
            for (const itemData of output.items) {
                const item = await Item.findOne({ name: itemData.item_name })
                if (item) {
                    // Find the batch and restore quantity
                    const batch = item.batches.find(b => b.batch_number === itemData.batch_number)
                    if (batch) {
                        batch.quantity += itemData.quantity
                    }
                    await item.save()
                }
            }
        }
        
        await Output.findByIdAndDelete(req.params.id)
        res.redirect('/outputs')
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

module.exports = router