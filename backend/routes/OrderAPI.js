const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const { requireAuth } = require('../middleware/auth');
const { priceItems, PricingError } = require('../utils/pricing');

// Validates the address, prices the items from the menu and saves the order
// for the logged-in user. userId and prices are never taken from the client.
async function placeOrder(req, res) {
    const { items, address } = req.body;
    if (typeof address !== 'string' || !address.trim()) {
        return res.status(400).json({ success: false, message: 'A delivery address is required.' });
    }
    try {
        const priced = await priceItems(items);
        await Order.create({
            userId: req.user.id,
            items: priced.items,
            totalPrice: priced.totalPrice,
            address: address.trim(),
        });
        return res.status(200).json({ success: true, message: 'Order saved successfully', totalPrice: priced.totalPrice });
    } catch (error) {
        if (error instanceof PricingError) {
            return res.status(400).json({ success: false, message: error.message });
        }
        console.error('Error saving order:', error);
        return res.status(500).json({ success: false, message: 'Error saving order' });
    }
}

// POST: Save order
router.post('/save-order', requireAuth, placeOrder);

// GET: Fetch the logged-in user's order history
router.get('/order-history', requireAuth, async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.user.id }).sort({ date: -1 });
        res.status(200).json(orders);
    } catch (error) {
        console.error('Error fetching order history:', error);
        res.status(500).json({ success: false, message: 'Error fetching order history' });
    }
});

// POST: Reorder (same rules as a new order; prices use the current menu)
router.post('/reorder', requireAuth, placeOrder);

module.exports = router;
