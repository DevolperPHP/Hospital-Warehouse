const express = require('express')
const multer = require('multer')
const methodOverride = require('method-override')
const app = express()
const db = require('./config/db')

// Configure multer for form data
const upload = multer()

// Middleware
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(express.static('public'))

// Method override middleware for DELETE requests
app.use(methodOverride('_method'))

// Debug middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`)
    console.log('Content-Type:', req.headers['content-type'])
    console.log('Body:', req.body)
    next()
})

// View Engine
app.set('view engine', 'ejs')
app.set('views', './views')

// Layout middleware
app.use((req, res, next) => {
    const originalRender = res.render
    res.render = function(view, options = {}) {
        const content = require('ejs').renderFile(
            `./views/${view}.ejs`,
            options,
            (err, html) => {
                if (err) return originalRender.call(this, view, options)
                
                const layoutOptions = {
                    title: options.title || 'نظام إدارة المستودعات',
                    currentPage: options.currentPage || '',
                    body: html
                }
                
                originalRender.call(this, 'layout', layoutOptions)
            }
        )
    }
    next()
})

// Routes
app.use('/', require('./routes/index'))
app.use('/items', require('./routes/items'))
app.use('/orders', require('./routes/orders'))
app.use('/inputs', require('./routes/inputs'))
app.use('/outputs', require('./routes/outputs'))

let PORT = 3000;

app.listen(PORT, (err) => {
    if (err) throw err;
    console.log(`Server is running on port : ${PORT}`);
    
})