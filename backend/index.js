const config = require('./config');
const connectToMongo = require('./db');
const { createApp } = require('./app');

connectToMongo()
    .then(() => {
        createApp().listen(config.port, () => {
            console.log(`API listening on port ${config.port}`);
        });
    })
    .catch((error) => {
        console.error('Could not connect to MongoDB:', error.message);
        process.exit(1);
    });
