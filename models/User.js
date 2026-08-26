const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { nanoid } = require('nanoid');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, select: false },
    balance: { type: mongoose.Schema.Types.Decimal128, default: 0.0 },
    status: {
      type: String,
      enum: ['active', 'suspended', 'banned'],
      default: 'active',
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    api_key: { type: String, unique: true, index: true },
    remember_token: { type: String, select: false },
    reset_password_token: { type: String, select: false },
    reset_password_expires: { type: Date, select: false },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

userSchema.pre('save', async function preSave(next) {
  if (!this.api_key) {
    this.api_key = `tz_${nanoid(32)}`;
  }
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.remember_token;
  delete obj.reset_password_token;
  delete obj.reset_password_expires;
  obj.balance = parseFloat(obj.balance.toString());
  return obj;
};

module.exports = mongoose.model('User', userSchema);
