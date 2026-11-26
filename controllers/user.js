const crypto = require("crypto");
const nodemailer = require("nodemailer");
const User = require("../models/user");

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

function createResetMailer() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

module.exports.renderLoginForm = (req, res) => res.render("login.ejs");
module.exports.renderRegisterForm = (req, res) => res.render("register.ejs");
module.exports.renderForgotPasswordForm = (req, res) => res.render("forgot-password.ejs");

module.exports.requestPasswordReset = async (req, res) => {
  const email = req.body.email?.trim();
  if (!email) {
    req.flash("error", "Enter the email address associated with your account.");
    return res.redirect("/forgot-password");
  }

  const mailer = createResetMailer();
  if (!mailer) {
    req.flash("error", "Password reset email is not configured. Please contact support.");
    return res.redirect("/forgot-password");
  }

  const normalizedEmail = email.toLowerCase();
  const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const user = await User.findOne({
    email: new RegExp(`^${escapedEmail}$`, "i"),
  });

  if (user) {
    const resetToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save();

    const baseUrl = (process.env.APP_BASE_URL || "http://localhost:5050").replace(/\/+$/, "");
    const resetUrl = `${baseUrl}/reset-password/${resetToken}`;
    try {
      await mailer.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: "Reset your WonderLust password",
        text: `Use this link within 15 minutes to reset your password: ${resetUrl}`,
        html: `<p>Use the link below within 15 minutes to reset your password.</p><p><a href="${resetUrl}">Reset password</a></p>`,
      });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      throw err;
    }
  }

  req.flash("success", "If an account matches that email, a password reset link has been sent.");
  res.redirect("/forgot-password");
};

module.exports.renderResetPasswordForm = async (req, res) => {
  const tokenHash = crypto.createHash("sha256").update(req.params.token).digest("hex");
  const user = await User.findOne({
    resetPasswordToken: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    req.flash("error", "That password reset link is invalid or has expired.");
    return res.redirect("/forgot-password");
  }

  res.render("reset-password.ejs", { token: req.params.token, error: null });
};

module.exports.resetPassword = async (req, res) => {
  const { password, confirmPassword } = req.body;
  if (!password || password.length < 8 || password !== confirmPassword) {
    return res.status(400).render("reset-password.ejs", {
      token: req.params.token,
      error: "Passwords must match and be at least 8 characters long.",
    });
  }

  const tokenHash = crypto.createHash("sha256").update(req.params.token).digest("hex");
  const user = await User.findOne({
    resetPasswordToken: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    req.flash("error", "That password reset link is invalid or has expired.");
    return res.redirect("/forgot-password");
  }

  await user.setPassword(password);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  req.flash("success", "Your password has been reset. You can now log in.");
  res.redirect("/login");
};

module.exports.register = async (req, res, next) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    req.flash("error", "Username, email, and password are required.");
    return res.redirect("/register");
  }

  try {
    await User.register(new User({ username, email }), password);
    req.flash("success", "Your account was created. You can now log in.");
    res.redirect("/login");
  } catch (err) {
    if (err.name === "UserExistsError" || err.code === 11000) {
      req.flash("error", "That username or email is already registered.");
      return res.redirect("/register");
    }

    next(err);
  }
};

module.exports.login = (req, res) => {
  req.flash("success", "You are logged in.");
  res.redirect("/listings");
};

module.exports.logout = (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }

    req.flash("success", "You are logged out.");
    res.redirect("/listings");
  });
};
