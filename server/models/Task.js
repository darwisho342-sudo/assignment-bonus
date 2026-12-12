import mongoose from 'mongoose';
import jsonOptions from './jsonOptions.js';

export const statuses = ['todo', 'doing', 'done'];

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  status: { type: String, required: true, enum: statuses, default: 'todo' },
  dueDate: Date
}, { timestamps: true, toJSON: jsonOptions });

export default mongoose.model('Task', taskSchema);
