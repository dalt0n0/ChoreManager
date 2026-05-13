require('dotenv').config();
require('express-async-errors');

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const authRouter = require('./src/routes/auth');
const adminRouter = require('./src/routes/admin');
const preferencesRouter = require('./src/routes/preferences');
const choresRouter = require('./src/routes/chores');
const eventsRouter = require('./src/routes/events');
const scheduleRouter = require('./src/routes/schedule');
const timeBlocksRouter = require('./src/routes/timeBlocks');
const sessionsRouter = require('./src/routes/sessions');
const metricsRouter = require('./src/routes/metrics');
const icalRouter = require('./src/routes/ical');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/preferences', preferencesRouter);
app.use('/api/chores', choresRouter);
app.use('/api/events', eventsRouter);
app.use('/api/schedule', scheduleRouter);
app.use('/api/time-blocks', timeBlocksRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/metrics', metricsRouter);
app.use('/api/ical', icalRouter);

app.use(errorHandler);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on :${PORT}`));
