const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const preferencesSchema = new mongoose.Schema(
  {
    defaultView: {
      type: String,
      enum: ['Dashboard', 'Analytics'],
      default: 'Dashboard',
    },
    defaultPriority: {
      type: String,
      enum: ['High', 'Med', 'Low'],
      default: 'Med',
    },
    compactDensity: {
      type: Boolean,
      default: false,
    },
    showTaskIds: {
      type: Boolean,
      default: true,
    },
    dueDateReminders: {
      type: Boolean,
      default: true,
    },
    highPriorityAlerts: {
      type: Boolean,
      default: true,
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [80, 'Full name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    handle: {
      type: String,
      trim: true,
      default: '',
    },
    role: {
      type: String,
      trim: true,
      default: 'Product Design',
    },
    location: {
      type: String,
      trim: true,
      default: 'Ghaziabad, India',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      default: 'Managing tasks, priorities, and personal deadlines in TaskFlow.',
    },
    focusAreas: {
      type: [String],
      default: [],
    },
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
    taskCounter: {
      type: Number,
      default: 100,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.handle && this.fullName) {
    const slug = this.fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
    this.handle = `@${slug || 'member'}`;
  }

  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
