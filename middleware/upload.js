const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'public', 'uploads')),
  filename: (req, file, cb) => {
    const unique = crypto.randomBytes(16).toString('hex');
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

function fileFilter(req, file, cb) {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    return cb(new Error('Only JPG, PNG or WEBP images are allowed'));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

module.exports = upload;

/*
 * NOTE for Vercel deployments:
 * Vercel's serverless filesystem is read-only except for /tmp, and /tmp is not
 * persistent between requests. Disk-based uploads (as configured above) will
 * NOT survive on Vercel. For production on Vercel, swap this storage engine
 * for a cloud object store (e.g. Cloudinary, AWS S3, Vercel Blob) - the rest
 * of the deposit/ticket code only needs a URL string back, so only this file
 * needs to change.
 */
