import { v2 as cloudinary } from 'cloudinary';

import { ENV } from './env.js';
import logger from './logger.js';

cloudinary.config({
  cloud_name: ENV.CLOUDINARY_CLOUD_NAME,
  api_key: ENV.CLOUDINARY_API_KEY,
  api_secret: ENV.CLOUDINARY_API_SECRET,
});

export const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'auto' },
      (error, result) => {
        if (error) resolve({ success: false });
        else resolve({ success: true, data: result });
      }
    );
    stream.end(buffer);
  });
};

export const deleteFromCloudinary = async (
  publicId,
  resourceType = 'image'
) => {
  try {
    for (const id of publicId) {
      const result = await cloudinary.uploader.destroy(id, {
        resource_type: resourceType,
      });
      return { success: result.result === 'ok', result: result.result };
    }
  } catch (error) {
    logger.error('Cloudinary deletion error:', error);
    return { success: false, error: error.message };
  }
};

export const updateImage = async (buffer, publicId) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { public_id: publicId, resource_type: 'auto' },
      (error, result) => {
        if (error) {
          logger.error('Cloudinary update error:', error);
          resolve({ success: false, error: error.message });
        } else {
          resolve({
            success: true,
            data: {
              public_id: result.public_id,
              url: result.secure_url,
            },
          });
        }
      }
    );
    stream.end(buffer);
  });
};
