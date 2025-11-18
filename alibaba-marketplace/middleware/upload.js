import multer from 'multer';
import path from 'path';
import fs from 'fs';
import cloudinary from 'cloudinary';
let storage;

/**
 * If Cloudinary env vars are present, use Cloudinary storage.
 * Otherwise fall back to local disk storage at `public/uploads`.
 */
if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  try {
    // dynamic import to avoid hard failure when package not present
    const { CloudinaryStorage } = await import('multer-storage-cloudinary');
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });

    storage = new CloudinaryStorage({
      cloudinary: cloudinary.v2,
      params: { folder: 'alibaba_products', allowed_formats: ['jpg', 'png', 'webp'] }
    });
  } catch (err) {
    // fall back to disk if Cloudinary storage package is missing
    storage = multer.diskStorage({
      destination: (req, file, cb) => {
        const uploadDir = path.join(process.cwd(), 'public', 'uploads');
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      },
      filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
    });
  }
} else {
  // Local disk storage fallback
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      fs.mkdirSync(uploadDir, { recursive: true });
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
  });
}

/**
 * Multer upload middleware. Use `upload.array('images', 5)` in routes.
 */
export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});