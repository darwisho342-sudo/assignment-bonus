import assert from 'node:assert/strict';
import app from './app.js';
import Course from './models/Course.js';

Course.find = () => { throw new Error('Simulated database failure'); };
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
try {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/courses`);
  const body = await response.json();
  assert.equal(response.status, 500);
  assert.deepEqual(body, { error: { status: 500, message: 'Internal server error', details: [] } });
  console.log(`HTTP/1.1 ${response.status} ${response.statusText}`);
  console.log(JSON.stringify(body));
} finally {
  server.close();
}
