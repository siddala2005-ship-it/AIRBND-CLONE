const express = require("express");
const passport = require("passport");
const wrapAsync = require("../utils/wrapAsync");
const userController = require("../controllers/user");

const router = express.Router();

router
  .route("/login")
  .get(userController.renderLoginForm)
  .post(
    passport.authenticate("local", {
      failureRedirect: "/login",
      failureFlash: "Invalid username or password.",
    }),
    userController.login
  );

router
  .route("/register")
  .get(userController.renderRegisterForm)
  .post(wrapAsync(userController.register));

router
  .route("/forgot-password")
  .get(userController.renderForgotPasswordForm)
  .post(wrapAsync(userController.requestPasswordReset));

router
  .route("/reset-password/:token")
  .get(wrapAsync(userController.renderResetPasswordForm))
  .post(wrapAsync(userController.resetPassword));

router
  .route("/logout")
  .post(userController.logout);

module.exports = router;
