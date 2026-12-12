import mongoose from 'mongoose';
import jsonOptions from './jsonOptions.js';

const courseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  code: { type: String, required: true, trim: true, uppercase: true, unique: true }
}, { timestamps: true, toJSON: jsonOptions });

export default mongoose.model('Course', courseSchema);
