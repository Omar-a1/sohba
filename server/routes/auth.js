const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Friendship = require("../models/Friendship");
const { BCRYPT_ROUNDS } = require("../config");
const {
  normalizeUsername,
  isValidUsername,
  normalizeEmail,
  isValidEmail,
  sanitizeText,
  validateAvatarUrl,
} = require("../validators");
const { toSafeUser } = require("../serializers");
const { createToken, requireAuth } = require("../middleware/auth");
const { HttpError } = require("../middleware/errorHandler");

const router = express.Router();

router.post("/signup", async (req, res, next) => {
  try {
    const body = req.body || {};
    const fullName = sanitizeText(body.fullName, 80);
    const username = normalizeUsername(body.username);
    const email = normalizeEmail(body.email);
    const password = typeof body.password === "string" ? body.password : "";
    const bio = sanitizeText(body.bio, 280);
    const location = sanitizeText(body.location, 80);

    if (!fullName || fullName.length < 2) {
      throw new HttpError(400, "Full name is required (at least 2 characters).");
    }

    if (!isValidUsername(username)) {
      throw new HttpError(
        400,
        "Username must be 3-32 characters and use only letters, numbers, dots, underscores, or hyphens."
      );
    }

    if (!isValidEmail(email)) {
      throw new HttpError(400, "Please provide a valid email address.");
    }

    if (password.length < 6) {
      throw new HttpError(400, "Password must be at least 6 characters long.");
    }
    if (password.length > 128) {
      throw new HttpError(400, "Password must be 128 characters or fewer.");
    }

    const avatarCheck = validateAvatarUrl(body.avatarUrl);
    if (!avatarCheck.valid) {
      throw new HttpError(400, avatarCheck.error);
    }

    const existingEmail = await User.exists({ email });
    if (existingEmail) {
      throw new HttpError(409, "An account with this email already exists.");
    }

    const existingUsername = await User.exists({ username });
    if (existingUsername) {
      throw new HttpError(409, "This username is already taken.");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const created = await User.create({
      fullName,
      username,
      email,
      passwordHash,
      bio,
      location,
      avatarUrl: avatarCheck.value,
    });

    const user = toSafeUser(created, { includeEmail: true });
    const token = createToken(user);

    res.status(201).json({ token, user });
  } catch (err) {
    if (err && err.code === 11000) {
      const field = err.keyPattern && err.keyPattern.email ? "email" : "username";
      return next(
        new HttpError(
          409,
          field === "email"
            ? "An account with this email already exists."
            : "This username is already taken."
        )
      );
    }
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const body = req.body || {};
    const rawIdentifier =
      body.identifier !== undefined
        ? body.identifier
        : body.email !== undefined
          ? body.email
          : body.username;
    const identifier =
      typeof rawIdentifier === "string" ? rawIdentifier.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!identifier || !password) {
      throw new HttpError(400, "Please enter your email or username and password.");
    }

    const userDoc = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    });

    if (!userDoc) {
      throw new HttpError(401, "Invalid email/username or password.");
    }

    const matches = await bcrypt.compare(password, userDoc.passwordHash);
    if (!matches) {
      throw new HttpError(401, "Invalid email/username or password.");
    }

    const user = toSafeUser(userDoc, { includeEmail: true });
    const token = createToken(user);

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = toSafeUser(req.user.doc, { includeEmail: true });
    const [friendsCount, pendingIncomingCount] = await Promise.all([
      Friendship.countDocuments({ user: req.user.id, status: "accepted" }),
      Friendship.countDocuments({ friend: req.user.id, status: "pending" }),
    ]);
    res.json({ user, friendsCount, pendingIncomingCount });
  } catch (err) {
    next(err);
  }
});

router.put("/profile", requireAuth, async (req, res, next) => {
  try {
    const body = req.body || {};
    const updates = {};

    if (Object.prototype.hasOwnProperty.call(body, "fullName")) {
      const cleaned = sanitizeText(body.fullName, 80);
      if (!cleaned || cleaned.length < 2) {
        throw new HttpError(400, "Full name must be at least 2 characters.");
      }
      updates.fullName = cleaned;
    }

    if (Object.prototype.hasOwnProperty.call(body, "bio")) {
      if (body.bio !== null && typeof body.bio !== "string") {
        throw new HttpError(400, "Bio must be a text string.");
      }
      updates.bio = sanitizeText(body.bio || "", 280);
    }

    if (Object.prototype.hasOwnProperty.call(body, "location")) {
      if (body.location !== null && typeof body.location !== "string") {
        throw new HttpError(400, "Location must be a text string.");
      }
      updates.location = sanitizeText(body.location || "", 80);
    }

    if (Object.prototype.hasOwnProperty.call(body, "avatarUrl")) {
      const avatarCheck = validateAvatarUrl(body.avatarUrl);
      if (!avatarCheck.valid) {
        throw new HttpError(400, avatarCheck.error);
      }
      updates.avatarUrl = avatarCheck.value;
    }

    const updatedDoc = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select("-passwordHash")
      .lean();

    const user = toSafeUser(updatedDoc, { includeEmail: true });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
