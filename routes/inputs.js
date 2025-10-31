const express = require('express')
const multer = require('multer')
const router = express.Router()
const Input = require('../models/Input')
const Item = require('../models/Item')

// Configure multer for form data
const upload = multer()

// Get all inputs
router.get('/', async (req, res) => {
    try {
        const inputs = await Input.find().sort({ date: -1 })
        res.render('inputs/index', {
            inputs,
            title: 'المدخلات',
            currentPage: 'inputs',
            searchQuery: ''
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Search inputs
router.get('/search', async (req, res) => {
    try {
        const { query } = req.query
        let searchCriteria = {}
        
        if (query) {
            searchCriteria = {
                $or: [
                    { transactionId: { $regex: query, $options: 'i' } },
                    { supplier: { $regex: query, $options: 'i' } },
                    { 'items.item_name': { $regex: query, $options: 'i' } }
                ]
            }
        }
        
        const inputs = await Input.find(searchCriteria).sort({ date: -1 })
        res.render('inputs/index', {
            inputs,
            title: 'بحث في المدخلات',
            currentPage: 'inputs',
            searchQuery: query
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show form to create new input
router.get('/new', (req, res) => {
    res.render('inputs/new', {
        title: 'إضافة مدخل جديد',
        currentPage: 'inputs'
    })
})

// Get input by ID
router.get('/:id', async (req, res) => {
    try {
        const input = await Input.findById(req.params.id)
        if (!input) {
            return res.status(404).send('Input not found')
        }
        res.render('inputs/show', {
            input,
            title: `تفاصيل المدخل ${input.transactionId}`,
            currentPage: 'inputs'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Show form to edit input
router.get('/:id/edit', async (req, res) => {
    try {
        const input = await Input.findById(req.params.id)
        if (!input) {
            return res.status(404).send('Input not found')
        }
        res.render('inputs/edit', {
            input,
            title: `تعديل المدخل ${input.transactionId}`,
            currentPage: 'inputs'
        })
    } catch (err) {
        console.error(err)
        res.status(500).send('Server Error')
    }
})

// Update input
router.put('/:id', upload.none(), async (req, res) => {
    try {
        const { supplier, notes } = req.body
        
        // Parse items from form data
        let items = []
        if (req.body.items) {
            try {
                items = JSON.parse(req.body.items)
            } catch (e) {
                console.error('Error parsing items:', e)
                items = []
            }
        } else if (req.body.item_name && Array.isArray(req.body.item_name)) {
            // Handle form data as arrays
            const itemNames = req.body.item_name
            const batchNumbers = req.body.batch_number
            const quantities = req.body.quantity
            const expireDates = req.body.expire_date
            
            for (let i = 0; i < itemNames.length; i++) {
                if (itemNames[i] && quantities[i]) {
                    items.push({
                        item_name: itemNames[i],
                        batch_number: batchNumbers[i] || null,
                        quantity: parseInt(quantities[i]),
                        expire_date: expireDates[i] || null
                    })
                }
            }
        }
        
        const input = await Input.findById(req.params.id)
        if (!input) {
            return res.status(404).send('Input not found')
        }
        
        // Update input fields
        input.supplier = supplier
        input.notes = notes
        input.items = items
        
        await input.save()
        
        // Update item inventory
        // First, remove existing batches from this input
        for (const itemData of input.items) {
            const item = await Item.findOne({ name: itemData.item_name })
            if (item) {
                item.batches = item.batches.filter(batch =>
                    batch.input_transaction_id !== input.transactionId
                )
                await item.save()
            }
        }
        
        // Then add updated batches
        for (const itemData of items) {
            let item = await Item.findOne({ name: itemData.item_name })
            
            if (!item) {
                // Create new item if it doesn't exist
                item = new Item({
                    name: itemData.item_name,
                    category: 'غير مصنف',
                    location: 'المخزن الرئيسي'
                })
            }
            
            // Add batch to item
            item.batches.push({
                batch_number: itemData.batch_number,
                added_date: new Date(),
                expire_date: itemData.expire_date || null,
                quantity: itemData.quantity,
                supplier: supplier,
                input_transaction_id: input.transactionId
            })
            
            await item.save()
        }
        
        res.redirect(`/inputs/${input._id}`)
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Server Error: ' + err.message })
    }
})

// Create new input
router.post('/', upload.none(), async (req, res) => {
    try {
        console.log('Request headers:', req.headers)
        console.log('Request body type:', typeof req.body)
        console.log('Request body:', req.body)
        
        if (!req.body) {
            console.error('req.body is undefined - middleware issue')
            return res.status(400).json({ error: 'Form data not properly parsed' })
        }
        
        // Handle form data
        const supplier = req.body.supplier || 'مجهول'
        const notes = req.body.notes || ''
        
        // Parse items from form data
        let items = []
        if (req.body.items) {
            try {
                items = JSON.parse(req.body.items)
            } catch (e) {
                console.error('Error parsing items:', e)
                items = []
            }
        } else if (req.body.item_name && Array.isArray(req.body.item_name)) {
            // Handle form data as arrays
            const itemNames = req.body.item_name
            const batchNumbers = req.body.batch_number
            const quantities = req.body.quantity
            const expireDates = req.body.expire_date
            
            for (let i = 0; i < itemNames.length; i++) {
                if (itemNames[i] && quantities[i]) {
                    items.push({
                        item_name: itemNames[i],
                        batch_number: batchNumbers[i] || null,
                        quantity: parseInt(quantities[i]),
                        expire_date: expireDates[i] || null
                    })
                }
            }
        }
        
        console.log('Parsed items:', items)
        
        console.log('Creating Input with data:', {
            supplier,
            items: items,
            notes
        })
        
        // Let the model generate the transaction ID
        const input = new Input({
            supplier,
            items: items,
            notes
        })
        
        console.log('Input object before save:', input)
        await input.save()
        console.log('Input saved successfully with ID:', input._id)
        
        // Update item inventory
        for (const itemData of items) {
            let item = await Item.findOne({ name: itemData.item_name })
            
            if (!item) {
                // Create new item if it doesn't exist
                item = new Item({
                    name: itemData.item_name,
                    category: 'غير مصنف',
                    location: 'المخزن الرئيسي'
                })
            }
            
            // Add batch to item using user-provided batch number
            item.batches.push({
                batch_number: itemData.batch_number,
                added_date: new Date(),
                expire_date: itemData.expire_date || null,
                quantity: itemData.quantity,
                supplier: supplier,
                input_transaction_id: input.transactionId
            })
            
            await item.save()
        }
        
        res.redirect(`/inputs/${input._id}`)
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Server Error: ' + err.message })
    }
})

// Delete input
router.delete('/:id', async (req, res) => {
    try {
        console.log('DELETE request for input ID:', req.params.id)
        const input = await Input.findById(req.params.id)
        if (!input) {
            console.log('Input not found')
            return res.status(404).send('Input not found')
        }
        
        console.log('Found input:', input.transactionId)
        
        // Remove batches from items
        for (const itemData of input.items) {
            const item = await Item.findOne({ name: itemData.item_name })
            if (item) {
                item.batches = item.batches.filter(batch =>
                    batch.input_transaction_id !== input.transactionId
                )
                await item.save()
            }
        }
        
        await Input.findByIdAndDelete(req.params.id)
        console.log('Input deleted successfully')
        res.redirect('/inputs')
    } catch (err) {
        console.error('Error deleting input:', err)
        res.status(500).send('Server Error')
    }
})

module.exports = router