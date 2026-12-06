const mongoose = require('mongoose');

const MAX_QTY_PER_ITEM = 50;

class PricingError extends Error { }

// Rebuilds order lines from the menu in the database so the client cannot
// choose its own prices. Each item is looked up by `id` (menu item _id) when
// present, otherwise by `name` (older orders only stored the name).
async function priceItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
        throw new PricingError('Order must contain at least one item.');
    }

    const menu = await mongoose.connection.collection('food_items').find({}).toArray();
    const byId = new Map(menu.map((food) => [String(food._id), food]));
    const byName = new Map(menu.map((food) => [food.name, food]));

    const pricedItems = items.map((item) => {
        const food = (item.id && byId.get(String(item.id))) || byName.get(item.name);
        if (!food) {
            throw new PricingError(`Unknown menu item: ${item.name || item.id}`);
        }
        const options = (food.options && food.options[0]) || {};
        const unitPrice = Number(options[item.size]);
        if (!Number.isFinite(unitPrice)) {
            throw new PricingError(`Invalid size "${item.size}" for ${food.name}.`);
        }
        const qty = Number(item.qty);
        if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
            throw new PricingError(`Invalid quantity for ${food.name}.`);
        }
        return { foodId: food._id, name: food.name, size: item.size, qty, price: unitPrice };
    });

    const totalPrice = pricedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    return { items: pricedItems, totalPrice };
}

module.exports = { priceItems, PricingError };
