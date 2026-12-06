const express = require('express');
const cors = require('cors');
const config = require('./config');
const connectToMongo = require('./db');

const app = express();

app.use(cors({
    origin: config.clientOrigins,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization', 'authToken'],
}));
app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.use('/api', require('./routes/CreateUser'));
app.use('/api', require('./routes/DisplayData'));
app.use('/api', require('./routes/OrderAPI'));

// Unknown routes
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Not found' });
});

// Anything thrown and not handled in a route
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ success: false, message: err.expose ? err.message : 'Server Error' });
});

connectToMongo()
    .then(() => {
        app.listen(config.port, () => {
            console.log(`API listening on port ${config.port}`);
        });
    })
    .catch((error) => {
        console.error('Could not connect to MongoDB:', error.message);
        process.exit(1);
    });
