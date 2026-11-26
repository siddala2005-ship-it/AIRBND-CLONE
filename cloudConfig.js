const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.Cloudinary_Cloud_Name;
const apiKey = process.env.CLOUDINARY_API_KEY || process.env.Cloudinary_API_Key;
const apiSecret = process.env.CLOUDINARY_API_SECRET || process.env.Cloudinary_API_Secret;

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "wonderlust",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
    transformation: [{ width: 800, height: 600, crop: "limit" }],
  },
});

module.exports = {
  cloudinary,
  storage,
  isConfigured: Boolean(cloudName && apiKey && apiSecret),
};