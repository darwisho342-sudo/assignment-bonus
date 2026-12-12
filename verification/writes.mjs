import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'http://127.0.0.1:8080';

async function request(path, method = 'GET', data) {
  const response = await fetch(`${base}/api/${path}`, {
    method,
    headers: data === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}

const original = await request('courses', 'POST', { name: 'Verification', code: 'CHECK' });
assert.equal(original.status, 201);
const { id } = original.body;
const change = await request(`courses/${id}`, 'PATCH', {
  name: ' Updated verification ', code: ' check-update ', id: 'ignored',
  createdAt: '2001-01-01', updatedAt: '2001-01-01'
});
assert.equal(change.status, 200);
assert.equal(change.body.name, 'Updated verification');
assert.equal(change.body.code, 'CHECK-UPDATE');
assert.equal(change.body.id, id);
assert.equal(change.body.createdAt, original.body.createdAt);
assert.notEqual(change.body.updatedAt, '2001-01-01T00:00:00.000Z');
assert.equal((await request(`courses/${id}`, 'PATCH', { name: 'x' })).status, 400);

const created = await request('tasks', 'POST', { title: 'Check update', course: id });
assert.equal(created.status, 201);
const path = `tasks/${created.body.id}`;
assert.equal((await request(path, 'PATCH', { status: 'almost' })).status, 400);
const updated = await request(path, 'PATCH', { status: 'done', dueDate: '2026-12-17' });
assert.equal(updated.status, 200);
assert.equal(updated.body.status, 'done');
assert.equal(updated.body.dueDate, '2026-12-17T00:00:00.000Z');
assert.equal(updated.body.course.id, id);
assert.equal((await request(path, 'PATCH', { dueDate: null })).body.dueDate, null);
assert.equal((await request(path, 'DELETE')).status, 204);
assert.equal((await request(path)).status, 404);
assert.equal((await request(`courses/${id}`, 'DELETE')).status, 204);
console.log('Course and task updates, validation, and deletions passed.');

for (let attempt = 0; attempt < 8; attempt += 1) {
  const course = await request('courses', 'POST', { name: 'Concurrent write check', code: 'RACE' });
  assert.equal(course.status, 201);
  const coursePath = `courses/${course.body.id}`;
  const [task, deletion] = await Promise.all([
    request('tasks', 'POST', { title: 'Concurrent write', course: course.body.id }),
    request(coursePath, 'DELETE')
  ]);

  if (task.status === 201) {
    assert.equal(deletion.status, 409);
    assert.equal((await request(coursePath)).status, 200);
    assert.equal((await request(`tasks/${task.body.id}`, 'DELETE')).status, 204);
    assert.equal((await request(coursePath, 'DELETE')).status, 204);
  } else {
    assert.equal(task.status, 404);
    assert.equal(deletion.status, 204);
  }
  assert.equal((await request(`tasks?course=${course.body.id}`)).body.total, 0);
}
console.log('Eight concurrent deletion and creation checks completed without orphaned tasks.');
