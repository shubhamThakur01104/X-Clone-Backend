import multer from 'multer';
import fs from 'fs';
import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '../util/ApiResponse.js';

const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

// Creating a upload Folder if it does not exist

const uploadDir = './public/temp/uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.memoryStorage();

const fileFilter = (_, file, cb) => {
  const allowedTypes = ALLOWED_FILE_TYPES;
  const mimetype = file.mimetype;

  if (allowedTypes.includes(mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'), false);
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter,
});

export const handleUploadError = (err, _, res, next) => {
  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'File too large. Maximum size is 5MB.',
      LIMIT_FILE_COUNT: 'Too many files. Maximum 5 files allowed.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field.',
    };
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json(
        new ApiResponse(false, messages[err.code], StatusCodes.BAD_REQUEST)
      );
  } else if (err) {
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json(new ApiResponse(false, err.message, StatusCodes.BAD_REQUEST));
  }
  next();
};
