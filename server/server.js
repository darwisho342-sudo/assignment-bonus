import mongoose from 'mongoose';
import config from './config.js';
import app from './app.js';
import Course from './models/Course.js';
import Task from './models/Task.js';

try {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([Course.init(), Task.init()]);
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`Study Tracker API listening on port ${config.port} (${config.nodeEnv})`);
  });
  server.on('error', (error) => {
    console.error('API listener failed', error);
    process.exit(1);
  });
} catch (error) {
  console.error('API startup failed', error);
  process.exit(1);
}
