require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { buildStarterTasks } = require('./starterTasks');

async function seedDatabase() {
  await connectDB();

  const demoEmail = 'maya@pineboard.studio';
  let user = await User.findOne({ email: demoEmail });

  if (!user) {
    user = await User.create({
      fullName: 'Maya Lin',
      email: demoEmail,
      password: 'password123',
      handle: '@mayalin',
      role: 'Product Design Lead',
      location: 'San Francisco, CA',
      bio: 'Leading design systems and release deliverables at TaskFlow Studio.',
      focusAreas: ['Design Systems', 'iOS v2.4'],
      taskCounter: 108,
    });
    console.log(`Created demo user: ${demoEmail} / password123`);
  } else {
    console.log(`Demo user already exists: ${demoEmail}`);
  }

  const existingTasks = await Task.countDocuments({ owner: user._id });
  if (existingTasks === 0) {
    const tasks = await Task.insertMany(buildStarterTasks(user._id));
    await Notification.create([
      {
        user: user._id,
        task: tasks[0]._id,
        type: 'high_priority',
        title: `High-Priority Sprint Deliverable (${tasks[0].taskCode})`,
        message: `"${tasks[0].title}" is currently In Progress.`,
      },
      {
        user: user._id,
        type: 'system',
        title: 'Sprint v2.4 Board Ready',
        message: '8 starter deliverables are loaded from MongoDB.',
      },
    ]);
    await ActivityLog.create([
      {
        user: user._id,
        task: tasks[0]._id,
        taskCode: tasks[0].taskCode,
        taskTitle: tasks[0].title,
        action: 'Moved to In Progress',
      },
      {
        user: user._id,
        task: tasks[7]._id,
        taskCode: tasks[7].taskCode,
        taskTitle: tasks[7].title,
        action: 'Marked Completed',
      },
      {
        user: user._id,
        task: tasks[2]._id,
        taskCode: tasks[2].taskCode,
        taskTitle: tasks[2].title,
        action: 'Updated Priority to High',
      },
    ]);
    console.log(`Seeded ${tasks.length} starter tasks for ${demoEmail}`);
  } else {
    console.log(`User already has ${existingTasks} tasks; skipping task seed.`);
  }

  await mongoose.connection.close();
}

seedDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
