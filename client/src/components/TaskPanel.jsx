import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { createTask, deleteTask, listTasks, updateTask } from '../api/tasks.js';
import StatusOptions from './StatusOptions.jsx';
import TaskForm from './TaskForm.jsx';

export default function TaskPanel({ courses, courseId }) {
  const [filters, setFilters] = useState({ page: 1, status: '', course: '' });
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);

  const course = courseId || filters.course;
  const { page, status } = filters;

  useEffect(() => {
    let active = true;
    setResult(null);
    setError('');

    listTasks({ page, status, course }).then((data) => {
      if (!active) return;
      const lastPage = Math.max(1, Math.ceil(data.total / data.limit));
      if (page > lastPage) {
        setFilters((previous) => ({ ...previous, page: lastPage }));
      } else {
        setResult(data);
      }
    }).catch((failure) => {
      if (active) setError(failure.message);
    });

    return () => { active = false; };
  }, [page, status, course, reload]);

  async function mutate(action) {
    setBusy(true);
    setActionError('');
    try {
      await action();
      setEditing(null);
      setReload((previous) => previous + 1);
      return true;
    } catch (failure) {
      setActionError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function setFilter(field, value) {
    setEditing(null);
    setFilters((previous) => ({ ...previous, [field]: value, page: 1 }));
  }

  return (
    <>
      <section className="panel" aria-labelledby="new-task">
        <h2 id="new-task">New task</h2>
        {courses.length > 0
          ? <TaskForm courses={courses} courseId={courseId} disabled={busy}
              onSave={(data) => mutate(() => createTask(data))} />
          : <p>Add a course to start creating tasks.</p>}
      </section>
      <section className="panel" aria-labelledby="task-list">
        <h2 id="task-list">Task list</h2>
        <div className="filters">
          <label>
            Filter by status
            <select value={status} onChange={(event) => setFilter('status', event.target.value)}>
              <option value="">All statuses</option>
              <StatusOptions />
            </select>
          </label>
          {!courseId && (
            <label>
              Filter by course
              <select value={course} onChange={(event) => setFilter('course', event.target.value)}>
                <option value="">All courses</option>
                {courses.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
              </select>
            </label>
          )}
        </div>
        {actionError && <p role="alert">{actionError}</p>}
        {error && <p role="alert">{error}</p>}
        {!result && !error && <p role="status">Loading tasks…</p>}
        {result?.items.length === 0 && <p>No tasks match these filters.</p>}
        {result?.items.length > 0 && (
          <ul className="rows">
            {result.items.map((task) => (
              <li key={task.id}>
                <div className="row">
                  <div>
                    <strong>{task.title}</strong>
                    <div className="task-meta">
                      {!courseId && task.course && <Link to={`/courses/${task.course.id}`}>{task.course.code}</Link>}
                      {task.dueDate && <time dateTime={task.dueDate.slice(0, 10)}>Due {task.dueDate.slice(0, 10)}</time>}
                    </div>
                  </div>
                  <div className="actions">
                    <select aria-label={`Status for ${task.title}`} value={task.status} disabled={busy}
                      onChange={(event) => mutate(() => updateTask(task.id, { status: event.target.value }))}>
                      <StatusOptions />
                    </select>
                    <button className="secondary" disabled={busy} onClick={() => setEditing(task.id)}>Edit</button>
                    <button className="danger" disabled={busy}
                      onClick={() => mutate(() => deleteTask(task.id))}>Delete</button>
                  </div>
                </div>
                {editing === task.id && (
                  <TaskForm task={task} disabled={busy} onCancel={() => setEditing(null)}
                    onSave={(data) => mutate(() => updateTask(task.id, data))} />
                )}
              </li>
            ))}
          </ul>
        )}
        {result && (
          <div className="pagination">
            <button className="secondary" disabled={page === 1}
              onClick={() => setFilterPage(page - 1)}>Previous</button>
            <span>Page {page} of {Math.max(1, Math.ceil(result.total / result.limit))} · {result.total} tasks</span>
            <button className="secondary" disabled={page >= Math.ceil(result.total / result.limit)}
              onClick={() => setFilterPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </>
  );

  function setFilterPage(nextPage) {
    setEditing(null);
    setFilters((previous) => ({ ...previous, page: nextPage }));
  }
}
