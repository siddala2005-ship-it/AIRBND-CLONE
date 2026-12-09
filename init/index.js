if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const mongoose = require("mongoose");
const initData = require("./data");
const Listing = require("../models/listing");

async function seedDatabase() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI must be configured before seeding.");
  }

  try {
    await mongoose.connect(mongoUri);
    const listingCount = await Listing.countDocuments();

    if (listingCount > 0) {
      console.log(`Seed skipped: the database already contains ${listingCount} listings.`);
      return;
    }

    const listings = await Listing.insertMany(initData.data);
    console.log(`Added ${listings.length} sample listings.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase().catch((err) => {
  console.error("Could not seed sample listings:", err);
  process.exitCode = 1;
});

