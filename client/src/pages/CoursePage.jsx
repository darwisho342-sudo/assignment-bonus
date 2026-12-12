import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { deleteCourse, getCourse, updateCourse } from '../api/courses.js';
import CourseForm from '../components/CourseForm.jsx';
import TaskPanel from '../components/TaskPanel.jsx';

export default function CoursePage() {
  const { id } = useParams();
  return <CourseDetails key={id} id={id} />;
}

function CourseDetails({ id }) {
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getCourse(id).then((data) => {
      if (active) setCourse(data);
    }).catch((failure) => {
      if (active) setError(failure.message);
    });
    return () => { active = false; };
  }, [id]);

  async function mutate(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (!course) return error ? <p role="alert">{error}</p> : <p role="status">Loading course…</p>;

  return (
    <>
      <p className="course-code">{course.code}</p>
      <h1>{course.name}</h1>
      <div className="layout">
        <aside className="panel">
          <h2>Course details</h2>
          {error && <p role="alert">{error}</p>}
          <CourseForm key={course.updatedAt} course={course} disabled={busy}
            onSave={(data) => mutate(async () => setCourse(await updateCourse(id, data)))} />
          <button className="danger" disabled={busy} onClick={() => mutate(async () => {
            await deleteCourse(id);
            navigate('/');
          })}>Delete course</button>
        </aside>
        <div className="stack"><TaskPanel courses={[course]} courseId={id} /></div>
      </div>
    </>
  );
}
