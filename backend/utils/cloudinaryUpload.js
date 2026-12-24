const { v2: cloudinary } = require('cloudinary');

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const CLOUDINARY_FOLDER = 'electromart/products';

/**
 * Checks that an environment value is present and not a placeholder string.
 */
function isValidCredential(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^(your_|placeholder|example|changeme|replace_|test_placeholder)/i.test(trimmed)) {
    return false;
  }
  if (/xxxx|<[^>]+>/i.test(trimmed)) {
    return false;
  }
  return true;
}

/**
 * Reads Cloudinary configuration strictly from backend environment variables.
 */
function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  const missing = [];
  if (!isValidCredential(cloudName)) missing.push('CLOUDINARY_CLOUD_NAME');
  if (!isValidCredential(apiKey)) missing.push('CLOUDINARY_API_KEY');
  if (!isValidCredential(apiSecret)) missing.push('CLOUDINARY_API_SECRET');

  if (missing.length > 0) {
    return {
      configured: false,
      missing,
    };
  }

  return {
    configured: true,
    cloudName: cloudName.trim(),
    apiKey: apiKey.trim(),
    apiSecret: apiSecret.trim(),
  };
}

/**
 * Inspects file magic bytes to verify genuine image signatures (JPEG, PNG, WebP).
 */
function detectImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

/**
 * Validates uploaded image presence, size, MIME type, and actual binary signature.
 */
function validateImageFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    return {
      valid: false,
      message: 'Please select an image file to upload.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      message: 'Uploaded image file is empty.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      message: 'Image size must not exceed 5 MB.',
    };
  }

  const mime = (file.mimetype || '').toLowerCase().trim();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      message: 'Unsupported file type. Only JPG, PNG, and WebP images are allowed.',
    };
  }

  const signature = detectImageSignature(file.buffer);
  if (!signature) {
    return {
      valid: false,
      message: 'Invalid or corrupted image file. Binary signature check failed.',
    };
  }

  const expectedFamily =
    mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpeg';
  if (signature !== expectedFamily) {
    return {
      valid: false,
      message: 'File extension/MIME type does not match actual image contents.',
    };
  }

  return {
    valid: true,
    format: signature,
  };
}

/**
 * Uploads a validated image buffer directly to Cloudinary's dedicated electromart/products folder.
 */
async function uploadProductImageBuffer(buffer) {
  const config = getCloudinaryConfig();
  if (!config.configured) {
    const err = new Error(
      `Cloudinary is not configured on the server. Missing environment variable(s): ${config.missing.join(', ')}.`
    );
    err.statusCode = 503;
    err.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw err;
  }

  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: CLOUDINARY_FOLDER,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          const uploadErr = new Error(
            error.message || 'Cloudinary rejected the image upload. Please verify Cloudinary settings.'
          );
          uploadErr.statusCode = error.http_code && error.http_code >= 400 ? 502 : 500;
          uploadErr.code = 'CLOUDINARY_UPLOAD_FAILED';
          return reject(uploadErr);
        }

        if (!result || !result.secure_url) {
          const missingUrlErr = new Error('Cloudinary did not return a secure image URL.');
          missingUrlErr.statusCode = 502;
          missingUrlErr.code = 'CLOUDINARY_UPLOAD_FAILED';
          return reject(missingUrlErr);
        }

        return resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

module.exports = {
  MAX_IMAGE_SIZE_BYTES,
  ALLOWED_MIME_TYPES,
  CLOUDINARY_FOLDER,
  getCloudinaryConfig,
  detectImageSignature,
  validateImageFile,
  uploadProductImageBuffer,
};
