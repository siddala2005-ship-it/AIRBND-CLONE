const multer = require("multer");
const { cloudinary, storage, isConfigured } = require("../cloudConfig");

const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype)) {
      const error = new Error("Upload a JPG, PNG, WEBP, or GIF image.");
      error.code = "INVALID_IMAGE_TYPE";
      return callback(error);
    }

    callback(null, true);
  },
}).single("image");
const urlOnlyUpload = multer().none();

module.exports.listingImage = (req, res, next) => {
  if (!isConfigured) {
    return urlOnlyUpload(req, res, (err) => {
      if (err instanceof multer.MulterError && err.code === "LIMIT_UNEXPECTED_FILE") {
        req.flash("error", "Image uploads are unavailable because Cloudinary is not configured.");
        return res.redirect(req.method === "PUT" ? `/listings/${req.params.id}/edit` : "/listings/new");
      }

      if (err) {
        return next(err);
      }

      next();
    });
  }

  imageUpload(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      req.flash("error", "Image must be 5 MB or smaller.");
      return res.redirect(req.method === "PUT" ? `/listings/${req.params.id}/edit` : "/listings/new");
    }

    if (err.code === "INVALID_IMAGE_TYPE" || err instanceof multer.MulterError) {
      req.flash("error", err.message || "Choose one image file to upload.");
      return res.redirect(req.method === "PUT" ? `/listings/${req.params.id}/edit` : "/listings/new");
    }

    next(err);
  });
};

module.exports.removeUploadedFile = async (file) => {
  if (!file?.filename) {
    return;
  }

  await cloudinary.uploader.destroy(file.filename, { resource_type: "image" });
};

module.exports.removeStoredImage = async (image) => {
  if (!image?.filename || !image.url?.includes("res.cloudinary.com")) {
    return;
  }

  await cloudinary.uploader.destroy(image.filename, { resource_type: "image" });
};

module.exports.isCloudinaryConfigured = isConfigured;
