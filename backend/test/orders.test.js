const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, signedInAgent, orderDetails, request } = require('./helpers');

describe('orders', () => {
    let app, items, alice, bob;
    before(async () => {
        ({ app, items } = await setup());
        alice = await signedInAgent(app, { email: 'alice@example.com' });
        bob = await signedInAgent(app, { email: 'bob@example.com' });
    });
    after(teardown);

    const line = (item, size, qty) => ({ id: String(item._id), name: item.name, size, qty });

    it('requires login', async () => {
        const res = await request(app).post('/api/save-order').send({ items: [], ...orderDetails });
        assert.equal(res.status, 401);
    });

    it('prices orders from the menu, ignoring client prices and user ids', async () => {
        const res = await alice.post('/api/save-order').send({
            ...orderDetails,
            userId: '507f1f77bcf86cd799439011',
            totalPrice: 1,
            items: [{ ...line(items[0], 'large', 2), price: 1 }, line(items[1], 'half', 1)],
        });
        assert.equal(res.status, 200);
        assert.equal(res.body.totalPrice, 2 * 350 + 80);

        const history = await alice.get('/api/order-history');
        assert.equal(history.body.length, 1);
        const [order] = history.body;
        assert.equal(order.totalPrice, 780);
        assert.equal(order.items[0].price, 350); // unit price
        assert.equal(order.status, 'placed');
        assert.equal(order.paymentMethod, 'cash');
        assert.equal(order.phone, orderDetails.phone);
    });

    for (const [label, body, message] of [
        ['unknown item', { items: [{ name: 'Nope', size: 'half', qty: 1 }] }, /Unknown menu item/],
        ['bad size', { items: [{ name: 'Margherita', size: 'huge', qty: 1 }] }, /Invalid size/],
        ['bad quantity', { items: [{ name: 'Margherita', size: 'large', qty: 0 }] }, /Invalid quantity/],
        ['empty order', { items: [] }, /at least one item/],
        ['missing phone', { items: [{ name: 'Margherita', size: 'large', qty: 1 }], phone: '' }, /contact number/],
        ['card payment', { items: [{ name: 'Margherita', size: 'large', qty: 1 }], paymentMethod: 'card' }, /payment method/],
    ]) {
        it(`rejects ${label}`, async () => {
            const res = await alice.post('/api/save-order').send({ ...orderDetails, ...body });
            assert.equal(res.status, 400);
            assert.match(res.body.message, message);
        });
    }

    it('shows each user only their own orders', async () => {
        assert.equal((await bob.get('/api/order-history')).body.length, 0);
    });

    it('reorders by id at current prices, only for the owner', async () => {
        const [previous] = (await alice.get('/api/order-history')).body;
        assert.equal((await bob.post('/api/reorder').send({ orderId: previous._id })).status, 404);

        const FoodItem = require('../models/FoodItem');
        await FoodItem.updateOne({ _id: items[0]._id }, { options: [{ regular: '200', large: '400' }] });

        const res = await alice.post('/api/reorder').send({ orderId: previous._id });
        assert.equal(res.status, 200);
        assert.equal(res.body.totalPrice, 2 * 400 + 80);
        const history = (await alice.get('/api/order-history')).body;
        assert.equal(history.length, 2);
        assert.equal(history[0].address, orderDetails.address);
    });

    it('serves the menu fresh from the database', async () => {
        const res = await request(app).get('/api/foodData');
        assert.equal(res.status, 200);
        assert.equal(res.body[0].length, 2);
        assert.equal(res.body[1].length, 2);
    });
});
