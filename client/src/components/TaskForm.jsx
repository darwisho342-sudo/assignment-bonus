import StatusOptions from './StatusOptions.jsx';

export default function TaskForm({ courses, courseId, task, disabled, onSave, onCancel }) {
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const data = {
      title: fields.get('title'),
      status: fields.get('status'),
      dueDate: fields.get('dueDate') || null
    };
    if (!task) data.course = courseId || fields.get('course');

    const saved = await onSave(data);
    if (saved && !task) form.reset();
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={disabled}>
        <label>Title<input name="title" required maxLength={120} defaultValue={task?.title} /></label>
        {!task && !courseId && (
          <label>
            Course
            <select name="course" required defaultValue="">
              <option value="" disabled>Choose a course</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.code} · {course.name}</option>)}
            </select>
          </label>
        )}
        <label>
          Status
          <select name="status" defaultValue={task?.status ?? 'todo'}><StatusOptions /></select>
        </label>
        <label>Due date<input type="date" name="dueDate" defaultValue={task?.dueDate?.slice(0, 10)} /></label>
        <button>{task ? 'Save task' : 'Add task'}</button>
        {onCancel && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
      </fieldset>
    </form>
  );
}
