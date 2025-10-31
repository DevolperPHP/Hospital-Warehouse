const express = require('express')
const router = express.Router()
const Item = require('../models/Item')
const Output = require('../models/Output')

// Get all item names for autocomplete
router.get('/api/names', async (req, res) => {
    try {
        const items = await Item.find({}, 'name').sort({ name: 1 })
        const names = items.map(item => item.name)
        res.json(names)
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Server Error' })
    }
})

// Get all items
router.get('/', async (req, res) => {
    try {
        const items = await Item.find()
        res.render('items/index', {
            items,
            title: 'المخزون',
            currentPage: 'items'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show form to add new item
router.get('/new', (req, res) => {
    res.render('items/new', {
        title: 'إضافة صنف جديد',
        currentPage: 'items'
    })
})

// Add new item
router.post('/', async (req, res) => {
    try {
        const { name, expire_date, quantity } = req.body
        const newItem = new Item({
            name,
            category: 'غير مصنف',
            location: 'المخزن الرئيسي',
            batches: [{
                batch_number: null,
                added_date: new Date(),
                expire_date: expire_date || null,
                quantity,
                supplier: 'مجهول',
                input_transaction_id: `INIT-${Date.now()}`
            }]
        })
        await newItem.save()
        res.redirect('/items')
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show item details
router.get('/:id', async (req, res) => {
    try {
        const item = await Item.findById(req.params.id)
        if (!item) {
            return res.status(404).send('Item not found')
        }
        
        // Fetch output transactions that include this item
        const outputs = await Output.find({
            'items.item_name': item.name
        }).sort({ date: -1 })
        
        res.render('items/show', {
            item,
            outputs,
            title: `تفاصيل الصنف ${item.name}`,
            currentPage: 'items'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show form to add new order to existing item
router.get('/:id/add-order', async (req, res) => {
    try {
        const item = await Item.findById(req.params.id)
        if (!item) {
            return res.status(404).send('Item not found')
        }
        res.render('items/add-order', {
            item,
            title: `إضافة طلبية لـ ${item.name}`,
            currentPage: 'items'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Add new batch to existing item
router.post('/:id/add-order', async (req, res) => {
    try {
        const { batch_number, expire_date, quantity } = req.body
        const item = await Item.findById(req.params.id)
        
        if (!item) {
            return res.status(404).send('Item not found')
        }
        
        item.batches.push({
            batch_number: batch_number || null,
            added_date: new Date(),
            expire_date: expire_date || null,
            quantity,
            supplier: 'مجهول',
            input_transaction_id: `MANUAL-${Date.now()}`
        })
        
        await item.save()
        res.redirect(`/items/${req.params.id}`)
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Edit batch
router.get('/:id/batch/:batchId/edit', async (req, res) => {
    try {
        const item = await Item.findById(req.params.id)
        if (!item) {
            return res.status(404).send('Item not found')
        }
        
        const batch = item.batches.id(req.params.batchId)
        if (!batch) {
            return res.status(404).send('Batch not found')
        }
        
        res.render('items/edit-batch', {
            item,
            batch,
            title: `تعديل دفعة ${batch.batch_number}`,
            currentPage: 'items'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Update batch
router.post('/:id/batch/:batchId/edit', async (req, res) => {
    try {
        const { expire_date, quantity } = req.body
        const item = await Item.findById(req.params.id)
        
        if (!item) {
            return res.status(404).send('Item not found')
        }
        
        const batch = item.batches.id(req.params.batchId)
        if (!batch) {
            return res.status(404).send('Batch not found')
        }
        
        batch.expire_date = expire_date || null
        batch.quantity = quantity
        
        await item.save()
        res.redirect(`/items/${req.params.id}`)
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Delete batch
router.delete('/:id/batch/:batchId', async (req, res) => {
    try {
        const item = await Item.findById(req.params.id)
        
        if (!item) {
            return res.status(404).send('Item not found')
        }
        
        item.batches.pull(req.params.batchId)
        await item.save()
        
        res.json({ success: true })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Server Error' })
    }
})

module.exports = router