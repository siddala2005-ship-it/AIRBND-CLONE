const express = require("express");
const mongoose = require("mongoose");
const Listing = require("../models/listing");
const wrapAsync = require("../utils/wrapAsync");
const listingController = require("../controllers/listing");
const upload = require("../middlewares/upload");

const router = express.Router();


function requireLogin(req, res, next) {
  if (!req.isAuthenticated()) {
    req.flash("error", "Please log in to continue.");
    return res.redirect("/login");
  }

  next();
}

async function requireListingOwner(req, res, next) { 
  if (!req.isAuthenticated()) {
    req.flash("error", "Please log in to manage listings.");
    return res.redirect("/login");
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).send("Listing not found.");
  }

  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return res.status(404).send("Listing not found.");
  }

  if (!listing.owner || listing.owner.toString() !== req.user._id.toString()) {
    req.flash("error", "Only the listing owner can edit or delete this listing.");
    return res.redirect(`/listings/${listing._id}`);
  }

  res.locals.listing = listing;
  next();
}

// Landing page redirects to the listings index.
router
  .route("/")
  .get(wrapAsync(listingController.index));

// Show the form used to create a listing.
router
  .route("/listings/new")
  .get(requireLogin, listingController.renderNewForm);

// List and create listing resources.
router
  .route("/listings")
  .get(wrapAsync(listingController.index))
  .post(requireLogin, upload.listingImage, wrapAsync(listingController.create));

// Show, update, and delete a listing resource.
router
  .route("/listings/:id")
  .get(wrapAsync(listingController.show))
  .put(requireListingOwner, upload.listingImage, wrapAsync(listingController.update))
  .delete(requireListingOwner, wrapAsync(listingController.destroy));

// Show the edit form for an existing listing.
router
  .route("/listings/:id/edit")
  .get(requireListingOwner, listingController.renderEditForm);

module.exports = router;