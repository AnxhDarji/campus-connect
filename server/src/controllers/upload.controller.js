import { uploadPoster, uploadQR, uploadBrochure, multerErrorHandler } from "../middleware/upload.js";
import { uploadBufferToCloudinary } from "../services/cloudinaryService.js";
import { v2 as cloudinary } from "cloudinary";

const FOLDER_MAP = {
  poster: "campus-connect/posters",
  qr: "campus-connect/qr-codes",
};

const handleImageUpload = (uploadMiddleware, type) => [
  (req, res, next) => {
    uploadMiddleware(req, res, (err) => {
      if (err) return multerErrorHandler(err, req, res, next);
      next();
    });
  },
  async (req, res, next) => {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded." });
    try {
      const url = await uploadBufferToCloudinary(
        req.file.buffer,
        FOLDER_MAP[type] || "campus-connect/uploads",
        req.file.mimetype
      );
      res.json({ success: true, url });
    } catch (err) {
      next(err);
    }
  },
];

// Brochures are PDFs — uploaded to Cloudinary as raw resource type
const handleBrochureUpload = [
  (req, res, next) => {
    uploadBrochure(req, res, (err) => {
      if (err) return multerErrorHandler(err, req, res, next);
      next();
    });
  },
  async (req, res, next) => {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded." });
    try {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "campus-connect/brochures", resource_type: "raw" },
          (error, result) => {
            if (error) return reject(new Error(`Cloudinary upload failed: ${error.message}`));
            resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      res.json({ success: true, url: result.secure_url });
    } catch (err) {
      next(err);
    }
  },
];

export const uploadPosterHandler = handleImageUpload(uploadPoster, "poster");
export const uploadQRHandler = handleImageUpload(uploadQR, "qr");
export const uploadBrochureHandler = handleBrochureUpload;
