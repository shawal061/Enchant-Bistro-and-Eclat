import { expect, test } from 'vitest';
import { reducer } from './ContextReducer';

const burger = { id: 'b1', name: 'Burger', size: 'half', qty: 1, price: 130, img: 'x.png' };

test('ADD puts a new item in the cart with its unit price', () => {
    const state = reducer([], { type: 'ADD', ...burger, qty: '2' });
    expect(state).toEqual([{ ...burger, qty: 2 }]);
});

test('ADD of the same item and size increases quantity, keeps unit price', () => {
    const state = reducer([burger], { type: 'ADD', ...burger, qty: 3 });
    expect(state).toHaveLength(1);
    expect(state[0].qty).toBe(4);
    expect(state[0].price).toBe(130);
});

test('same item in a different size is a separate line', () => {
    const state = reducer([burger], { type: 'ADD', ...burger, size: 'full', price: 220 });
    expect(state).toHaveLength(2);
});

test('UPDATE_QTY and REMOVE match on id and size', () => {
    const cart = [burger, { ...burger, size: 'full', price: 220 }];
    expect(reducer(cart, { type: 'UPDATE_QTY', id: 'b1', size: 'full', qty: '5' })[1].qty).toBe(5);
    expect(reducer(cart, { type: 'REMOVE', id: 'b1', size: 'half' })).toEqual([cart[1]]);
});

test('CLEAR empties the cart', () => {
    expect(reducer([burger], { type: 'CLEAR' })).toEqual([]);
});
