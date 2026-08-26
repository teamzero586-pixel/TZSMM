const mongoose = require('mongoose');
const crypto = require('crypto');

const ALGO = 'aes-256-cbc';

function getEncKey() {
  // Derive a 32-byte key from JWT_SECRET so we don't need a separate secret.
  const secret = process.env.JWT_SECRET || 'fallback_dev_secret_change_me';
  return crypto.createHash('sha256').update(secret).digest();
}

function encrypt(text) {
  if (!text) return text;
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, getEncKey(), iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
}

function decrypt(payload) {
  if (!payload || !payload.includes(':')) return payload;
  const [ivHex, dataHex] = payload.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGO, getEncKey(), iv);
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

const providerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    api_url: { type: String, required: true, trim: true },
    // Stored encrypted at rest; never sent to frontend (excluded via toSafeJSON).
    api_key: { type: String, required: true, select: false },
    currency: { type: String, default: 'USD' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

providerSchema.pre('save', function preSave(next) {
  if (this.isModified('api_key')) {
    this.api_key = encrypt(this.api_key);
  }
  next();
});

providerSchema.methods.getDecryptedApiKey = function getDecryptedApiKey() {
  return decrypt(this.api_key);
};

providerSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.api_key;
  return obj;
};

module.exports = mongoose.model('Provider', providerSchema);
