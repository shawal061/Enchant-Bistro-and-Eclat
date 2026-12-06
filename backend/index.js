const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const config = require('./config');
const connectToMongo = require('./db');

const { apiLimiter } = require('./middleware/rateLimit');

const app = express();
app.set('trust proxy', config.trustProxy);

app.use(helmet());
app.use(cors({
    origin: config.clientOrigins,
    credentials: true, // allow the session cookie
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type'],
}));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.use('/api', require('./routes/auth'));
app.use('/api', require('./routes/DisplayData'));
app.use('/api', require('./routes/OrderAPI'));
app.use('/api/admin', require('./routes/admin'));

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
