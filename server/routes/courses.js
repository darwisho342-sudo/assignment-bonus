import { Router } from 'express';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import HttpError from '../middleware/HttpError.js';
import writeCourseOrTask from './courseWrites.js';
import { readFields, readUpdate, validateId } from './validate.js';

const router = Router();
const editableFields = ['name', 'code'];

router.get('/', async (_req, res) => {
  res.json(await Course.find().sort({ name: 1, _id: 1 }));
});

router.get('/:id', async (req, res) => {
  validateId(req.params.id);
  const course = await Course.findById(req.params.id);
  if (!course) throw new HttpError(404, 'Course not found');
  res.json(course);
});

router.post('/', async (req, res) => {
  const course = await Course.create(readFields(req.body, editableFields));
  res.status(201).json(course);
});

router.patch('/:id', async (req, res) => {
  validateId(req.params.id);
  const data = readUpdate(req.body, editableFields);
  const course = await Course.findByIdAndUpdate(req.params.id, data, {
    returnDocument: 'after',
    runValidators: true
  });
  if (!course) throw new HttpError(404, 'Course not found');
  res.json(course);
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  validateId(id);
  await writeCourseOrTask(async () => {
    if (await Task.exists({ course: id })) {
      throw new HttpError(409, 'This course still has tasks');
    }
    const course = await Course.findByIdAndDelete(id);
    if (!course) throw new HttpError(404, 'Course not found');
  });
  res.status(204).end();
});

export default router;
