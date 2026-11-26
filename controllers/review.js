const mongoose = require("mongoose");
const Listing = require("../models/listing");
const Review = require("../models/reviews");

module.exports.create = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return res.status(404).send("Listing not found.");
  }

  const reviewData = req.body?.review;
  if (!reviewData) {
    req.flash("error", "Review data is required.");
    return res.redirect(`/listings/${listing._id}`);
  }

  const newReview = new Review({
    ...reviewData,
    author: req.user._id,
  });
  listing.reviews.push(newReview);
  await newReview.save();
  await listing.save();
  req.flash("success", "Review added successfully.");
  res.redirect(`/listings/${listing._id}`);
};

module.exports.destroy = async (req, res) => {
  const { listingId, reviewId } = req.params;
  if (!mongoose.isValidObjectId(listingId) || !mongoose.isValidObjectId(reviewId)) {
    return res.status(404).send("Review not found.");
  }

  const listing = await Listing.findById(listingId);
  if (!listing) {
    return res.status(404).send("Listing not found.");
  }

  const belongsToListing = listing.reviews.some((id) => id.toString() === reviewId);
  if (!belongsToListing) {
    return res.status(404).send("Review not found.");
  }

  const review = await Review.findById(reviewId);
  if (!review) {
    return res.status(404).send("Review not found.");
  }

  const isReviewAuthor = review.author?.toString() === req.user._id.toString();
  const isListingOwner = listing.owner?.toString() === req.user._id.toString();
  if (!isReviewAuthor && !isListingOwner) {
    req.flash("error", "Only the review author or listing owner can delete this review.");
    return res.redirect(`/listings/${listing._id}`);
  }

  listing.reviews.pull(reviewId);
  await Review.findByIdAndDelete(reviewId);
  await listing.save();
  req.flash("success", "Review deleted successfully.");
  res.redirect(`/listings/${listing._id}`);
};
