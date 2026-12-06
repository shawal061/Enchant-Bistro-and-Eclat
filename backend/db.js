const mongoose = require('mongoose');
const { mongoURI } = require('./config');

// Connects to MongoDB. Data is queried per request in the routes, so menu
// changes show up without restarting the server.
async function connectToMongo() {
    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoURI);
    console.log('Connected to MongoDB');
}

module.exports = connectToMongo;
