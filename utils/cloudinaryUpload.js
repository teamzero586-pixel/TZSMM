const { Readable } = require('stream');
const crypto = require('crypto');
const cloudinary = require('../config/cloudinary');

/**
 * Uploads an in-memory buffer (from multer's memoryStorage) to Cloudinary.
 * Never touches the local filesystem - safe for Vercel's read-only filesystem.
 *
 * Generates a unique public_id per upload so files never overwrite each other.
 * Rejects on any Cloudinary/network error so the caller can fail the request
 * cleanly instead of saving a broken/invalid record.
 *
 * @param {Buffer} buffer - raw file bytes (req.file.buffer)
 * @param {Object} options
 * @param {string} options.folder - Cloudinary folder, e.g. 'smm-panel/deposit-proofs'
 * @param {string} [options.filenamePrefix] - prefix added to the generated public_id
 * @returns {Promise<{secure_url: string, public_id: string}>}
 */
function uploadBufferToCloudinary(buffer, { folder, filenamePrefix = 'file' } = {}) {
  return new Promise((resolve, reject) => {
    if (!buffer || buffer.length === 0) {
      return reject(new Error('No file data to upload'));
    }

    const uniqueId = crypto.randomBytes(16).toString('hex');
    const publicId = `${filenamePrefix}_${uniqueId}`;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: false, // unique public_id per upload already prevents collisions
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result || !result.secure_url) {
          return reject(new Error('Cloudinary did not return a secure URL'));
        }
        resolve(result);
      }
    );

    Readable.from(buffer).pipe(uploadStream);
  });
}

module.exports = { uploadBufferToCloudinary };
