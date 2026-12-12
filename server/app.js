import express from 'express';
import courses from './routes/courses.js';
import tasks from './routes/tasks.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json());
app.use('/api/courses', courses);
app.use('/api/tasks', tasks);
app.use(notFound);
app.use(errorHandler);

export default app;
