const express = require('express');
const mongoose = require('mongoose');
const FoodItem = require('../models/FoodItem');
const FoodCategory = require('../models/FoodCategory');
const Order = require('../models/Order');
const { ORDER_STATUSES } = require('../models/Order');
const { requireAuth } = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');

const router = express.Router();
router.use(requireAuth, requireAdmin);

const isId = (id) => mongoose.Types.ObjectId.isValid(id);

// Only these fields can be set from the admin page
function menuFields(body) {
    const sizes = {};
    for (const [size, price] of Object.entries((body.options && body.options[0]) || {})) {
        sizes[String(size).trim()] = String(price).trim();
    }
    return {
        CategoryName: body.CategoryName,
        name: body.name,
        img: body.img,
        description: body.description,
        options: [sizes],
    };
}

function sendValidationError(res, error) {
    const first = Object.values(error.errors)[0];
    return res.status(400).json({ success: false, message: first ? first.message : 'Invalid data' });
}

async function ensureCategory(name) {
    if (name && !(await FoodCategory.exists({ CategoryName: name }))) {
        await FoodCategory.create({ CategoryName: name });
    }
}

// ----- Menu -----

router.get('/menu', async (req, res, next) => {
    try {
        const [items, categories] = await Promise.all([
            FoodItem.find({}).sort({ CategoryName: 1, name: 1 }).lean(),
            FoodCategory.find({}).sort({ CategoryName: 1 }).lean(),
        ]);
        res.json({ success: true, items, categories });
    } catch (error) { next(error); }
});

router.post('/menu', async (req, res, next) => {
    try {
        const item = await FoodItem.create(menuFields(req.body));
        await ensureCategory(item.CategoryName);
        res.status(201).json({ success: true, item });
    } catch (error) {
        if (error.name === 'ValidationError') return sendValidationError(res, error);
        next(error);
    }
});

router.put('/menu/:id', async (req, res, next) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: 'Menu item not found' });
    try {
        const item = await FoodItem.findByIdAndUpdate(req.params.id, menuFields(req.body), { new: true, runValidators: true });
        if (!item) return res.status(404).json({ success: false, message: 'Menu item not found' });
        await ensureCategory(item.CategoryName);
        res.json({ success: true, item });
    } catch (error) {
        if (error.name === 'ValidationError') return sendValidationError(res, error);
        next(error);
    }
});

router.delete('/menu/:id', async (req, res, next) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: 'Menu item not found' });
    try {
        const item = await FoodItem.findByIdAndDelete(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Menu item not found' });
        res.json({ success: true });
    } catch (error) { next(error); }
});

// ----- Orders -----

router.get('/orders', async (req, res, next) => {
    try {
        const filter = ORDER_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
        const orders = await Order.find(filter)
            .sort({ date: -1 })
            .limit(200)
            .populate('userId', 'name email')
            .lean();
        res.json({ success: true, orders, statuses: ORDER_STATUSES });
    } catch (error) { next(error); }
});

router.patch('/orders/:id/status', async (req, res, next) => {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!ORDER_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ success: false, message: 'Unknown status' });
    }
    try {
        const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
        res.json({ success: true, order });
    } catch (error) { next(error); }
});

module.exports = router;
