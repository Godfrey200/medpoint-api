import { v2 as cloudinary } from "cloudinary";
import env from "./env.js";

/**
 * Cloudinary configuration.
 * Used only for patient profile photos.
 * Validation of file type (jpg/png) and size (max 2MB) happens in the upload middleware.
 */
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export default cloudinary;
