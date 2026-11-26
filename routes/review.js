const express = require("express");
const wrapAsync = require("../utils/wrapAsync");
const { reviewSchema } = require("../schema");
const reviewController = require("../controllers/review");

const router = express.Router();

function requireLogin(req, res, next) {
  if (!req.isAuthenticated()) {
    req.flash("error", "Please log in to add or delete a review.");
    return res.redirect("/login");
  }

  next();
}

// Validate review form data before the route saves it.
const validateReview = (req, res, next) => {
  const { error } = reviewSchema.validate(req.body);

  if (error) {
    req.flash("error", error.details[0].message);
    return res.redirect(`/listings/${req.params.id}`);
  }

  next();
};

// Add a validated review and associate it with the parent listing.
router
  .route("/listings/:id/reviews")
  .post(requireLogin, validateReview, wrapAsync(reviewController.create));

// Remove a review from its listing's reference array.
router
  .route("/listings/:listingId/reviews/:reviewId")
  .delete(requireLogin, wrapAsync(reviewController.destroy));

module.exports = router;