const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, signedInAgent, makeAdmin, orderDetails, request } = require('./helpers');

describe('admin', () => {
    let app, items, admin, customer;
    before(async () => {
        ({ app, items } = await setup());
        customer = await signedInAgent(app, { email: 'customer@example.com' });
        admin = await signedInAgent(app, { email: 'boss@example.com' });
        await makeAdmin('boss@example.com');
    });
    after(teardown);

    it('is closed to visitors and customers', async () => {
        assert.equal((await request(app).get('/api/admin/orders')).status, 401);
        assert.equal((await customer.get('/api/admin/orders')).status, 403);
        assert.equal((await customer.post('/api/admin/menu').send({})).status, 403);
    });

    it('reports admin status on /me', async () => {
        assert.equal((await admin.get('/api/me')).body.user.isAdmin, true);
    });

    it('lists orders with customer names and updates their status', async () => {
        await customer.post('/api/save-order').send({
            ...orderDetails,
            items: [{ id: String(items[0]._id), name: items[0].name, size: 'regular', qty: 1 }],
        });
        const list = await admin.get('/api/admin/orders');
        assert.equal(list.status, 200);
        assert.equal(list.body.orders.length, 1);
        assert.equal(list.body.orders[0].userId.name, 'Test User');

        const id = list.body.orders[0]._id;
        assert.equal((await admin.patch(`/api/admin/orders/${id}/status`).send({ status: 'eaten' })).status, 400);
        const updated = await admin.patch(`/api/admin/orders/${id}/status`).send({ status: 'out_for_delivery' });
        assert.equal(updated.body.order.status, 'out_for_delivery');
        assert.equal((await customer.get('/api/order-history')).body[0].status, 'out_for_delivery');

        const filtered = await admin.get('/api/admin/orders?status=delivered');
        assert.equal(filtered.body.orders.length, 0);
    });

    it('creates, updates and deletes menu items', async () => {
        const invalid = await admin.post('/api/admin/menu').send({ name: 'Bad', CategoryName: 'X', options: [{}] });
        assert.equal(invalid.status, 400);

        const created = await admin.post('/api/admin/menu').send({
            name: 'Mango Lassi', CategoryName: 'Drinks', description: 'Cold', options: [{ regular: '90' }],
        });
        assert.equal(created.status, 201);
        const id = created.body.item._id;

        const menu = (await request(app).get('/api/foodData')).body;
        assert.ok(menu[0].some((item) => item.name === 'Mango Lassi'));
        assert.ok(menu[1].some((cat) => cat.CategoryName === 'Drinks')); // category created

        const updated = await admin.put(`/api/admin/menu/${id}`).send({
            name: 'Mango Lassi', CategoryName: 'Drinks', options: [{ regular: '95', large: '140' }],
        });
        assert.deepEqual(updated.body.item.options, [{ regular: '95', large: '140' }]);

        assert.equal((await admin.delete(`/api/admin/menu/${id}`)).status, 200);
        assert.equal((await admin.delete(`/api/admin/menu/${id}`)).status, 404);
        assert.equal((await admin.put('/api/admin/menu/not-an-id').send({})).status, 404);
    });
});
