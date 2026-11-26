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
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/wonderlust";

const sessionoptions = {
  secret: "secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true, // Prevents client-side JavaScript from accessing the cookie
    maxAge: 1000 * 60 * 60 * 24 * 7 // 1 week
  }
};


// Configure the template engine and views folder
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "/views"));

// Middleware setup for form handling, overrides, and static assets
app.use(session(sessionoptions));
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



// Middleware to make flash messages available in all views
app.get("/session-test", (req, res) => {
  req.session.test = "hello";
  res.send("Session saved");
});

app.use(methodOverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Connect to MongoDB when the application starts
async function main() {
  await mongoose.connect(MONGO_URI);
  console.log("database connected");
}

main().catch((err) => console.log(err));

app.use("/", listingRoutes);
app.use("/", reviewRoutes);
app.use("/", userRoutes);

app.get("/demo", async (req, res, next) => {
  try {
    const username = "sao";
    const email = "sao@gmail.com";
    const existingUser = await User.findOne({ username });
    const demoUser = existingUser || await User.register(new User({ username, email }), "sao123");

    res.json({
      message: existingUser ? "Demo account already exists." : "Demo account registered.",
      user: {
        id: demoUser._id,
        username: demoUser.username,
        email: demoUser.email
      }
    });
  } catch (err) {
    next(err);
  }
});

// Central error handler for runtime issues
app.use((err, req, res, next) => {
  console.error(err);
  res
    .status(err.statusCode || 500)
    .render("error.ejs", { error: err.message || "Something went wrong." });
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).render("error.ejs", { error: "Page not found." });
});


app.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});
