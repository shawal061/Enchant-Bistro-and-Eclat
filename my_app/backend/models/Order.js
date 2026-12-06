const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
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
    date: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Order', OrderSchema);
