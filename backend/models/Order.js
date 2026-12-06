const mongoose = require('mongoose');

const ORDER_STATUSES = ['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
const PAYMENT_METHODS = ['cash']; // card/PayPal need a payment provider (see TODO-OWNER.md)

const OrderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true,
    },
    items: [
        {
            foodId: { type: mongoose.Schema.Types.ObjectId },
            name: { type: String, required: true },
            price: { type: Number, required: true }, // unit price
            qty: { type: Number, required: true },
            size: { type: String, required: true },
        }
    ],
    totalPrice: { type: Number, required: true },
    address: { type: String, required: true },
    // Optional for orders placed before these fields existed
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'cash' },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
    date: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Order', OrderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
