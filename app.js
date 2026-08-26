const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');

const { connectDB } = require('./config/database');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { requireAuth, requireAdmin, optionalAuth } = require('./middleware/auth');
const { generalLimiter } = require('./middleware/rateLimiters');

const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');
const pageRoutes = require('./routes/pages');

const app = express();

// Trust proxy (needed on Vercel/behind a reverse proxy for correct secure cookies / rate limiting).
app.set('trust proxy', 1);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(mongoSanitize()); // strips $ and . operators from user input to prevent NoSQL injection
app.use(generalLimiter);
app.use(express.static(path.join(__dirname, 'public')));

// Connect to MongoDB on every cold start (connectDB is idempotent / connection-cached).
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// --- JSON API ---
app.use('/api/auth', authRoutes);
app.use('/api/admin', requireAuth, requireAdmin, adminRoutes);
app.use('/api', apiRoutes);

// --- Server-rendered pages (frontend) ---
app.use('/', optionalAuth, pageRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
