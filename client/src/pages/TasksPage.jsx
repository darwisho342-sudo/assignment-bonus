import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { createCourse, listCourses } from '../api/courses.js';
import CourseForm from '../components/CourseForm.jsx';
import TaskPanel from '../components/TaskPanel.jsx';

export default function TasksPage() {
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listCourses().then((items) => {
      if (active) setCourses(items);
    }).catch((failure) => {
      if (active) setError(failure.message);
    });
    return () => { active = false; };
  }, []);

  async function addCourse(data) {
    setBusy(true);
    setError('');
    try {
      const course = await createCourse(data);
      setCourses((previous) => [...previous, course].sort((a, b) => a.name.localeCompare(b.name)));
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Tasks</h1>
      <div className="layout">
        <aside className="panel" aria-labelledby="courses">
          <h2 id="courses">Courses</h2>
          {error && <p role="alert">{error}</p>}
          {!courses && !error && <p role="status">Loading courses…</p>}
          {courses && (
            <>
              {courses.length === 0 && <p>No courses yet.</p>}
              <ul className="rows course-list">
                {courses.map((course) => (
                  <li key={course.id}>
                    <Link to={`/courses/${course.id}`}><strong>{course.code}</strong><span>{course.name}</span></Link>
                  </li>
                ))}
              </ul>
              <CourseForm disabled={busy} onSave={addCourse} />
            </>
          )}
        </aside>
        <div className="stack">{courses && <TaskPanel courses={courses} />}</div>
      </div>
    </>
  );
}
