const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    taskCode: {
      type: String,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [160, 'Task title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['To Do', 'In Progress', 'Completed'],
        message: 'Status must be To Do, In Progress, or Completed',
      },
      default: 'To Do',
    },
    priority: {
      type: String,
      enum: {
        values: ['High', 'Med', 'Low'],
        message: 'Priority must be High, Med, or Low',
      },
      default: 'Med',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    category: {
      type: String,
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

taskSchema.index({ owner: 1, status: 1, priority: 1 });
taskSchema.index({ owner: 1, dueDate: 1 });
taskSchema.index({ owner: 1, createdAt: -1 });

/**
 * Formats a task document for frontend consumption, keeping both `_id`,
 * `id` (the Mongo _id string), `taskCode` (e.g. TSK-104), and YYYY-MM-DD `dueDate`.
 */
taskSchema.methods.toClientJSON = function toClientJSON() {
  const obj = this.toObject();
  return {
    _id: obj._id.toString(),
    id: obj._id.toString(),
    taskCode: obj.taskCode || `TSK-${obj._id.toString().slice(-4).toUpperCase()}`,
    title: obj.title,
    description: obj.description,
    status: obj.status,
    priority: obj.priority,
    dueDate: obj.dueDate ? new Date(obj.dueDate).toISOString().slice(0, 10) : '',
    category: obj.category || '',
    tags: Array.isArray(obj.tags) ? obj.tags : [],
    owner: obj.owner,
    completedAt: obj.completedAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

module.exports = mongoose.model('Task', taskSchema);
