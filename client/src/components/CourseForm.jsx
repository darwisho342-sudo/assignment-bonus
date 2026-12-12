export default function CourseForm({ course, disabled, onSave }) {
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const saved = await onSave({ name: fields.get('name'), code: fields.get('code') });
    if (saved && !course) form.reset();
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={disabled}>
        <label>Course name<input name="name" required minLength={2} maxLength={80}
          defaultValue={course?.name} /></label>
        <label>Course code<input name="code" required defaultValue={course?.code} /></label>
        <button>{course ? 'Save course' : 'Add course'}</button>
      </fieldset>
    </form>
  );
}
