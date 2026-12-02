const mongoose = require("mongoose");
const Listing = require("../models/listing");
const { removeUploadedFile, removeStoredImage } = require("../middlewares/upload");

//use:it is a utility function that wraps asynchronous route handlers in Express.js. It helps to catch any errors that may occur during the execution of the asynchronous code and pass them to the next middleware (usually an error handler) for proper handling. This prevents unhandled promise rejections and allows for cleaner error handling in Express applications.
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const mapboxToken = process.env.MAP_TOKEN;
const geoCodingClient = mapboxToken
  ? mbxGeocoding({ accessToken: mapboxToken })
  : null;


const DEFAULT_IMAGE_URL =
  "https://metropolitan.realestate/wp-content/uploads/2023/05/fairway-villas-06.jpg";

function normalizePrice(value) {
  if (value === undefined || value === null || value === "") {
    return 0;
  }

  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : null;
}

function prepareListingPayload(body = {}, file, existingImage = {}) {
  const listingData = body.Listing || body;
  const imageUrl = listingData?.image?.url?.trim() || "";
  const uploadedImageUrl = file?.path || "";
  const selectedImageUrl = uploadedImageUrl || imageUrl || existingImage.url || DEFAULT_IMAGE_URL;
  const formData = {
    title: listingData?.title?.trim() || "",
    description: listingData?.description?.trim() || "",
    image: { url: uploadedImageUrl || imageUrl || existingImage.url || "" },
    price: listingData?.price ?? "",
    location: listingData?.location?.trim() || "",
    country: listingData?.country?.trim() || "",
  };
  const price = normalizePrice(formData.price);

  return {
    formData,
    data: {
      title: formData.title,
      description: formData.description,
      image: {
        filename: file?.filename || (selectedImageUrl === existingImage.url ? existingImage.filename : undefined),
        url: selectedImageUrl,
      },
      price: price ?? 0,
      location: formData.location,
      country: formData.country,
    },
    error: price === null ? "Price must be a valid number." : null,
  };
}

async function getListingCoordinates(location, country) {
  if (!geoCodingClient || !location) {
    return null;
  }

  try {
    const query = [location, country].filter(Boolean).join(", ");
    const geoData = await geoCodingClient
      .forwardGeocode({ query, limit: 1 })
      .send();
    const coordinates = geoData.body.features[0]?.geometry?.coordinates;

    return Array.isArray(coordinates) && coordinates.length === 2
      ? coordinates
      : null;
  } catch (err) {
    console.error("Error fetching geocoding data:", err);
    return null;
  }
}

module.exports.index = async (req, res) => {
  const allListings = await Listing.find({}).populate("owner").sort({ _id: -1 });
  res.render("index.ejs", { allListings });
};

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs", { listingData: {}, error: null });
};

module.exports.create = async (req, res) => {
  const payload = prepareListingPayload(req.body, req.file);

  if (payload.error) {
    await removeUploadedFile(req.file);
    return res.status(400).render("listings/new.ejs", {
      listingData: payload.formData,
      error: payload.error,
    });
  }

  payload.data.coordinates = await getListingCoordinates(
    payload.data.location,
    payload.data.country
  );

  try {
    const newListing = new Listing({
      ...payload.data,
      owner: req.user._id,
    });
    await newListing.save();
    req.flash("success", "Listing created successfully.");
    res.redirect("/listings");
  } catch (err) {
    await removeUploadedFile(req.file);
    console.error(err);
    return res.status(400).render("listings/new.ejs", {
      listingData: payload.formData,
      error: err.message,
    });
  }
};



module.exports.show = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).send("Listing not found.");
  }

  const list = await Listing.findById(id)
    .populate("reviews")
    .populate("owner");
  if (!list) {
    return res.status(404).send("Listing not found.");
  }

  if (!list.coordinates?.length) {
    const coordinates = await getListingCoordinates(list.location, list.country);
    if (coordinates) {
      list.coordinates = coordinates;
      await list.save();
    }
  }

  list.reviews.sort((a, b) => {
    const aDate = a.createdAt || a._id.getTimestamp();
    const bDate = b.createdAt || b._id.getTimestamp();
    return bDate - aDate || b._id.toString().localeCompare(a._id.toString());
  });

  res.render("listings/show.ejs", { list });
};

module.exports.renderEditForm = (req, res) => {
  res.render("listings/edit.ejs", { list: res.locals.listing, error: null });
};

module.exports.update = async (req, res) => {
  const { id } = req.params;
  const currentListing = res.locals.listing;
  const payload = prepareListingPayload(req.body, req.file, currentListing.image);

  if (payload.error) {
    await removeUploadedFile(req.file);
    return res.status(400).render("listings/edit.ejs", {
      list: {
        ...currentListing.toObject(),
        ...payload.formData,
        image: {
          url: payload.formData.image.url || currentListing.image?.url || DEFAULT_IMAGE_URL,
        },
      },
      error: payload.error,
    });
  }

  payload.data.coordinates = await getListingCoordinates(
    payload.data.location,
    payload.data.country
  );

  try {
    const updatedListing = await Listing.findByIdAndUpdate(
      id,
      payload.data,
      { runValidators: true, new: true }
    );

    if (!updatedListing) {
      await removeUploadedFile(req.file);
      return res.status(404).send("Listing not found.");
    }

    if (payload.data.image.url !== currentListing.image?.url) {
      try {
        await removeStoredImage(currentListing.image);
      } catch (cleanupError) {
        console.error("Could not remove the previous Cloudinary image:", cleanupError);
        req.flash("error", "Listing updated, but its previous Cloudinary image could not be removed.");
      }
    }
    req.flash("success", "Listing updated successfully.");
    res.redirect(`/listings/${id}`);
  } catch (err) {
    await removeUploadedFile(req.file);
    res.status(400).render("listings/edit.ejs", {
      list: {
        ...currentListing.toObject(),
        ...payload.formData,
        image: {
          url: payload.formData.image.url || currentListing.image?.url || DEFAULT_IMAGE_URL,
        },
      },
      error: err.message,
    });
  }
};

module.exports.destroy = async (req, res) => {
  const deletedListing = await Listing.findByIdAndDelete(req.params.id);
  if (deletedListing) {
    try {
      await removeStoredImage(deletedListing.image);
    } catch (cleanupError) {
      console.error("Could not remove the listing image from Cloudinary:", cleanupError);
      req.flash("error", "Listing deleted, but its Cloudinary image could not be removed.");
    }
  }

  req.flash(
    deletedListing ? "success" : "error",
    deletedListing ? "Listing deleted successfully." : "Listing not found."
  );
  res.redirect("/listings");
};
