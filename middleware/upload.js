const multer = require('multer');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

// Files are kept in memory (not written to disk) so the controller can stream
// them straight to Cloudinary. This also makes uploads work on Vercel, whose
// serverless filesystem is read-only outside of /tmp.
const storage = multer.memoryStorage();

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
 * NOTE: this middleware only validates and buffers the file in memory
 * (req.file.buffer). The actual upload to Cloudinary happens in the
 * controller that uses this middleware (see utils/cloudinaryUpload.js),
 * so this file never needs to know about any particular route's storage
 * folder or naming convention.
 */
