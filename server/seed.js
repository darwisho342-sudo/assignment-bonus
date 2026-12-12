import config from './config.js';

const courses = [
  { name: 'Web Programming', code: 'WEB101', tasks: [
    { title: 'Build the Express routes', status: 'done' },
    { title: 'Test the Compose stack', status: 'doing' },
    { title: 'Review React Router', status: 'todo' }
  ] },
  { name: 'Database Systems', code: 'DB201', tasks: [
    { title: 'Practice MongoDB queries', status: 'doing' },
    { title: 'Review indexes', status: 'todo' }
  ] }
];

async function request(path, body) {
  const response = await fetch(`http://127.0.0.1:${config.port}/api/${path}`, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error.message);
  return data;
}

try {
  const existingCourses = await request('courses');
  let added = 0;

  for (const { name, code, tasks } of courses) {
    const course = existingCourses.find((item) => item.code === code) ?? await request('courses', { name, code });
    const titles = new Set();
    let page = 1;
    let result;
    do {
      result = await request(`tasks?course=${course.id}&limit=50&page=${page}`);
      for (const task of result.items) titles.add(task.title);
      page += 1;
    } while ((page - 1) * result.limit < result.total);

    for (const task of tasks) {
      if (titles.has(task.title)) continue;
      await request('tasks', { ...task, course: course.id });
      added += 1;
    }
  }

  console.log(`Seed complete. Added ${added} tasks.`);
} catch (error) {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
}
