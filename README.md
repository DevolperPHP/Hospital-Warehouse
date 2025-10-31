# Storage Management System

A Node.js and Express-based storage management system that allows you to manage items and orders with expiration dates and quantities.

## Features

- **Items Management**: Add items with name, expiration date, and quantity
- **Order History**: Track all orders added to each item
- **Sales Orders**: Create sales orders with multiple items
- **Dashboard**: Overview of items and orders statistics
- **Expiration Tracking**: Visual indicators for expired items

## Prerequisites

- Node.js installed on your system
- MongoDB running on your system (default connection: mongodb://127.0.0.1:27017/ahmed)

## Installation

1. Clone or download this project
2. Navigate to the project directory
3. Install dependencies:
   ```bash
   npm install
   ```

## Running the Application

1. Make sure MongoDB is running on your system
2. Start the application:
   ```bash
   node app.js
   ```
3. Open your browser and navigate to: http://localhost:3000

## Project Structure

```
├── app.js                 # Main application file
├── package.json           # Project dependencies
├── config/
│   └── db.js             # Database configuration
├── models/
│   ├── Item.js           # Item model with orders array
│   ├── Order.js          # Order model for sales
│   └── User.js           # User model (for future authentication)
├── routes/
│   ├── index.js          # Home page routes
│   ├── items.js          # Items management routes
│   └── orders.js         # Orders management routes
├── views/
│   ├── index.ejs         # Dashboard/home page
│   ├── items/            # Items management views
│   │   ├── index.ejs     # List all items
│   │   ├── new.ejs       # Add new item form
│   │   ├── show.ejs      # Item details
│   │   └── add-order.ejs # Add order to item form
│   └── orders/           # Orders management views
│       ├── index.ejs     # List all orders
│       ├── new.ejs       # Create new order form
│       └── show.ejs      # Order details
└── public/
    └── css/
        └── style.css     # Custom styles
```

## Usage

### Managing Items

1. Navigate to `/items` to see all items
2. Click "Add New Item" to create a new item with initial order
3. Click "View" on any item to see its details and order history
4. Click "Add Order" to add more quantity to an existing item

### Managing Orders

1. Navigate to `/orders` to see all sales orders
2. Click "Create New Order" to create a new sales order with multiple items
3. Click "View" on any order to see its details

### Dashboard

1. Navigate to `/` to see the dashboard
2. View statistics for total items and orders
3. See recent items and orders

## Data Models

### Item Model
```javascript
{
    name: String,
    orders: [{
        added_date: Date,
        expire_date: Date,
        quantity: Number
    }]
}
```

### Order Model
```javascript
{
    date: Date,
    items: [{
        item_name: String,
        expire_date: Date,
        quantity: Number
    }]
}
```

## Technologies Used

- Node.js
- Express.js
- MongoDB with Mongoose
- EJS (Embedded JavaScript templates)
- Bootstrap 4 for styling
- jQuery for dynamic form interactions