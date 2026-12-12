// One API process owns course and task writes. Keep the related check and write
// together so deleting a course cannot race with creating a task for it.
let pending = Promise.resolve();

export default function writeCourseOrTask(write) {
  const result = pending.then(write);
  pending = result.catch(() => {});
  return result;
}
