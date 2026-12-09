if(process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}



const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const ejsMate = require("ejs-mate");
const methodOverride = require("method-override");
const listingRoutes = require("./routes/listing");
const reviewRoutes = require("./routes/review");
const userRoutes = require("./routes/user");
const session = require("express-session");
//use:it is a middleware that allows you to manage user sessions in your application. It provides a way to store and retrieve data for individual users across multiple requests. Sessions are commonly used for authentication, storing user preferences, and maintaining stateful interactions with users.
const { MongoStore } = require("connect-mongo");
const flash = require("connect-flash");
//use:it is a middleware that allows you to use flash messages in your application. Flash messages are temporary messages that can be stored in the session and displayed to the user on the next request. They are often used to provide feedback to users after they perform an action, such as submitting a form or logging in.
const passport = require("passport");
//use:it is a popular authentication middleware for Node.js applications. It provides a simple and flexible way to handle user authentication, including login, logout, and session management. Passport supports various authentication strategies, such as local username/password, OAuth, and social logins (e.g., Google, Facebook).
const LocalStrategy = require("passport-local");
//use:it is a specific authentication strategy provided by Passport.js for handling local authentication using a username and password. It allows you to authenticate users based on their credentials stored in your application's database.
const User = require("./models/user");
const app = express();

// Basic server configuration
const PORT = process.env.PORT || 5050;
const isProduction = process.env.NODE_ENV === "production";
const MONGO_URI = process.env.MONGO_URI || (isProduction ? undefined : "mongodb://127.0.0.1:27017/wonderlust");
const SESSION_SECRET = process.env.SESSION_SECRET || (isProduction ? undefined : "local-development-session-secret");

if (!MONGO_URI) {
  throw new Error("MONGO_URI must be configured.");
}

if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be configured.");
}

if (isProduction) {
  app.set("trust proxy", 1);
}

const sessionOptions = {
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: MONGO_URI,
    crypto: {
      secret: SESSION_SECRET
    }
  }), 

  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24 * 7 // 1 week
  }
};


// Configure the template engine and views folder
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "/views"));

app.get("/healthz", (_req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ status: "unavailable" });
  }

  res.json({ status: "ok" });
});

// Middleware setup for form handling, overrides, and static assets
app.use(session(sessionOptions));
app.use(flash());
app.use((req, res, next) => {
  res.locals.flashMessages = {
    success: req.flash("success"),
    error: req.flash("error")
  };
  next();
});


/////AUTHENTICATION SETUP/////

// Initialize Passport for authentication
app.use(passport.initialize());
//use:it is a middleware provided by Passport.js that initializes Passport for use in the application. It sets up the necessary configurations and prepares Passport to handle authentication requests. This middleware should be added before any routes that require authentication, as it enables Passport to process login attempts and manage user sessions.
app.use(passport.session());
app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  next();
});
//use:it is a middleware provided by Passport.js that integrates Passport with the Express session. It allows Passport to maintain user authentication state across multiple requests by storing user information in the session. When a user logs in, their authentication details are serialized and stored in the session, and on subsequent requests, Passport can deserialize the user information from the session to identify the authenticated user.
passport.use(new LocalStrategy(User.authenticate()));
//use:it is a middleware provided by Passport.js that defines the strategy for serializing user information into the session. This is typically used to store a unique identifier for the user in the session, allowing Passport to quickly identify the authenticated user on subsequent requests.
passport.serializeUser(User.serializeUser());
//use:it is a middleware provided by Passport.js that defines the strategy for deserializing user information from the session. This is used to retrieve the user object from the database based on the unique identifier stored in the session.
passport.deserializeUser(User.deserializeUser());



app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use("/", listingRoutes);
app.use("/", reviewRoutes);
app.use("/", userRoutes);

// Central error handler for runtime issues
app.use((err, req, res, next) => {
  console.error(err);
  res
    .status(err.statusCode || 500)
    .render("error.ejs", {
      error: isProduction ? "Something went wrong." : err.message || "Something went wrong."
    });
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).render("error.ejs", { error: "Page not found." });
});


async function startServer() {
  await mongoose.connect(MONGO_URI);
  console.log("database connected");

  const server = app.listen(PORT, () => {
    console.log(`server running on port ${PORT}`);
  });

  server.on("error", (err) => {
    console.error("Server failed to start:", err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error("Application startup failed:", err);
  process.exit(1);
});
