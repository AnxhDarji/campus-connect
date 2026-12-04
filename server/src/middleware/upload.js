import multer from "multer";

// Use memory storage — files are held as Buffer in req.file.buffer
// and uploaded directly to Cloudinary, never written to the local filesystem.
const storage = multer.memoryStorage();

const POSTER_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const QR_TYPES = ["image/png", "image/jpeg", "image/jpg"];
const BROCHURE_TYPES = ["application/pdf"];

const fileFilter = (allowedMimes) => (req, file, cb) => {
  if (allowedMimes.includes(file.mimetype)) cb(null, true);
  else cb(new Error(`Invalid file type: ${file.mimetype}`), false);
};

export const uploadPoster = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: fileFilter(POSTER_TYPES),
}).single("poster");

export const uploadQR = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter(QR_TYPES),
}).single("qr");

export const uploadBrochure = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: fileFilter(BROCHURE_TYPES),
}).single("brochure");

export const uploadCompletionPhotos = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: fileFilter(POSTER_TYPES),
}).array("photos", 10);

export const multerErrorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message?.startsWith("Invalid file type")) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next(err);
};
