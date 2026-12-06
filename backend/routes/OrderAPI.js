const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Order = require('../models/Order');
const { PAYMENT_METHODS } = require('../models/Order');
const { requireAuth } = require('../middleware/auth');
const { priceItems, PricingError } = require('../utils/pricing');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s\-()]{6,20}$/;

// Validates the delivery details, prices the items from the menu and saves
// the order for the logged-in user. userId and prices never come from the client.
async function placeOrder(req, res) {
    const { items, address, phone, email, paymentMethod = 'cash' } = req.body;
    const problems = [];
    if (typeof address !== 'string' || !address.trim()) problems.push('A delivery address is required.');
    if (typeof phone !== 'string' || !PHONE_RE.test(phone.trim())) problems.push('A valid contact number is required.');
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) problems.push('A valid email address is required.');
    if (!PAYMENT_METHODS.includes(paymentMethod)) problems.push('That payment method is not available.');
    if (problems.length) {
        return res.status(400).json({ success: false, message: problems[0], errors: problems });
    }

    try {
        const priced = await priceItems(items);
        const order = await Order.create({
            userId: req.user.id,
            items: priced.items,
            totalPrice: priced.totalPrice,
            address: address.trim(),
            phone: phone.trim(),
            email: email.trim(),
            paymentMethod,
        });
        return res.status(200).json({
            success: true,
            message: 'Order saved successfully',
            orderId: order._id,
            totalPrice: priced.totalPrice,
        });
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

// POST: Reorder one of the user's previous orders by id. Items are re-priced
// from the current menu; address, phone, email and payment method are copied.
router.post('/reorder', requireAuth, async (req, res) => {
    const { orderId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({ success: false, message: 'Unknown order.' });
    }
    try {
        const previous = await Order.findOne({ _id: orderId, userId: req.user.id }).lean();
        if (!previous) {
            return res.status(404).json({ success: false, message: 'Order not found.' });
        }
        const priced = await priceItems(previous.items.map(({ foodId, name, size, qty }) => ({ id: foodId, name, size, qty })));
        const order = await Order.create({
            userId: req.user.id,
            items: priced.items,
            totalPrice: priced.totalPrice,
            address: previous.address,
            phone: previous.phone,
            email: previous.email,
            paymentMethod: previous.paymentMethod || 'cash',
        });
        return res.json({ success: true, message: 'Reorder placed successfully', orderId: order._id, totalPrice: priced.totalPrice });
    } catch (error) {
        if (error instanceof PricingError) {
            return res.status(400).json({ success: false, message: `Can't reorder: ${error.message}` });
        }
        console.error('Error placing reorder:', error);
        return res.status(500).json({ success: false, message: 'Error placing reorder' });
    }
});

module.exports = router;
