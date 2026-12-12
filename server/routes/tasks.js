import { Router } from 'express';
import Course from '../models/Course.js';
import Task, { statuses } from '../models/Task.js';
import HttpError from '../middleware/HttpError.js';
import writeCourseOrTask from './courseWrites.js';
import { readFields, readUpdate, validateId } from './validate.js';

const router = Router();
const editableFields = ['title', 'status', 'dueDate'];
const courseFields = 'name code';

function positiveInteger(value, fallback, field, max = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (typeof value !== 'string' || !/^\d+$/.test(value) ||
      !Number.isSafeInteger(number) || number < 1 || number > max) {
    throw new HttpError(400, `Invalid ${field}`);
  }
  return number;
}

router.get('/', async (req, res) => {
  const filter = {};
  const { status, course } = req.query;
  if (status !== undefined) {
    if (!statuses.includes(status)) throw new HttpError(400, 'Invalid status');
    filter.status = status;
  }
  if (course !== undefined) {
    validateId(course);
    filter.course = course;
  }

  const limit = positiveInteger(req.query.limit, 10, 'limit', 50);
  const page = positiveInteger(req.query.page, 1, 'page', Math.floor(Number.MAX_SAFE_INTEGER / limit));
  const [items, total] = await Promise.all([
    Task.find(filter).sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit).limit(limit).populate('course', courseFields),
    Task.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

router.get('/:id', async (req, res) => {
  validateId(req.params.id);
  const task = await Task.findById(req.params.id).populate('course', courseFields);
  if (!task) throw new HttpError(404, 'Task not found');
  res.json(task);
});

router.post('/', async (req, res) => {
  const data = readFields(req.body, [...editableFields, 'course']);
  if (data.course !== undefined) validateId(data.course);
  const task = await writeCourseOrTask(async () => {
    if (data.course !== undefined && !await Course.exists({ _id: data.course })) {
      throw new HttpError(404, 'Course not found');
    }
    const created = await Task.create(data);
    return created.populate('course', courseFields);
  });
  res.status(201).json(task);
});

router.patch('/:id', async (req, res) => {
  validateId(req.params.id);
  const data = readUpdate(req.body, editableFields);
  const task = await Task.findByIdAndUpdate(req.params.id, data, {
    returnDocument: 'after',
    runValidators: true
  }).populate('course', courseFields);
  if (!task) throw new HttpError(404, 'Task not found');
  res.json(task);
});

router.delete('/:id', async (req, res) => {
  validateId(req.params.id);
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');
  res.status(204).end();
});

export default router;
