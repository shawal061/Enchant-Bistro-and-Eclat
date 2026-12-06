// Replaces the menu collections (food_items, foodCategory) with the JSON in
// backend/data. Users and orders are not touched.
// Usage: npm run seed
const mongoose = require('mongoose');
const connectToMongo = require('../db');
const foodItems = require('../data/foodItems.json');
const foodCategories = require('../data/foodCategories.json');

async function replaceCollection(name, docs) {
    const collection = mongoose.connection.collection(name);
    await collection.deleteMany({});
    await collection.insertMany(docs);
    console.log(`${name}: inserted ${docs.length} documents`);
}

connectToMongo()
    .then(async () => {
        await replaceCollection('food_items', foodItems);
        await replaceCollection('foodCategory', foodCategories);
    })
    .then(() => mongoose.disconnect())
    .catch((error) => {
        console.error('Seeding failed:', error.message);
        process.exit(1);
    });
