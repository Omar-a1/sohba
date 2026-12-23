const express = require("express");
const bcrypt = require("bcryptjs");
const { getDb } = require("../db");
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

function getFriendsCount(db, userId) {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM friendships WHERE user_id = ?")
    .get(userId);
  return Number(row.count);
}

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

    const db = getDb();
    const existingEmail = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(email);
    if (existingEmail) {
      throw new HttpError(409, "An account with this email already exists.");
    }

    const existingUsername = db
      .prepare("SELECT id FROM users WHERE username = ?")
      .get(username);
    if (existingUsername) {
      throw new HttpError(409, "This username is already taken.");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const createdAt = new Date().toISOString();

    const info = db
      .prepare(
        `INSERT INTO users (full_name, username, email, password_hash, bio, location, avatar_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        fullName,
        username,
        email,
        passwordHash,
        bio,
        location,
        avatarCheck.value,
        createdAt
      );

    const userRow = db
      .prepare(
        "SELECT id, full_name, username, email, bio, location, avatar_url, created_at FROM users WHERE id = ?"
      )
      .get(Number(info.lastInsertRowid));

    const user = toSafeUser(userRow, { includeEmail: true });
    const token = createToken(user);

    res.status(201).json({ token, user });
  } catch (err) {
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

    const db = getDb();
    const userRow = db
      .prepare(
        `SELECT id, full_name, username, email, password_hash, bio, location, avatar_url, created_at
         FROM users
         WHERE email = ? OR username = ?`
      )
      .get(identifier, identifier);

    if (!userRow) {
      throw new HttpError(401, "Invalid email/username or password.");
    }

    const matches = await bcrypt.compare(password, userRow.password_hash);
    if (!matches) {
      throw new HttpError(401, "Invalid email/username or password.");
    }

    const user = toSafeUser(userRow, { includeEmail: true });
    const token = createToken(user);

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  const db = getDb();
  const user = toSafeUser(req.user.row, { includeEmail: true });
  const friendsCount = getFriendsCount(db, req.user.id);
  res.json({ user, friendsCount });
});

router.put("/profile", requireAuth, (req, res, next) => {
  try {
    const body = req.body || {};
    const current = req.user.row;

    let nextFullName = current.full_name;
    if (Object.prototype.hasOwnProperty.call(body, "fullName")) {
      const cleaned = sanitizeText(body.fullName, 80);
      if (!cleaned || cleaned.length < 2) {
        throw new HttpError(400, "Full name must be at least 2 characters.");
      }
      nextFullName = cleaned;
    }

    let nextBio = current.bio || "";
    if (Object.prototype.hasOwnProperty.call(body, "bio")) {
      if (body.bio !== null && typeof body.bio !== "string") {
        throw new HttpError(400, "Bio must be a text string.");
      }
      nextBio = sanitizeText(body.bio || "", 280);
    }

    let nextLocation = current.location || "";
    if (Object.prototype.hasOwnProperty.call(body, "location")) {
      if (body.location !== null && typeof body.location !== "string") {
        throw new HttpError(400, "Location must be a text string.");
      }
      nextLocation = sanitizeText(body.location || "", 80);
    }

    let nextAvatarUrl = current.avatar_url || "";
    if (Object.prototype.hasOwnProperty.call(body, "avatarUrl")) {
      const avatarCheck = validateAvatarUrl(body.avatarUrl);
      if (!avatarCheck.valid) {
        throw new HttpError(400, avatarCheck.error);
      }
      nextAvatarUrl = avatarCheck.value;
    }

    const db = getDb();
    db.prepare(
      `UPDATE users
       SET full_name = ?, bio = ?, location = ?, avatar_url = ?
       WHERE id = ?`
    ).run(nextFullName, nextBio, nextLocation, nextAvatarUrl, req.user.id);

    const updatedRow = db
      .prepare(
        "SELECT id, full_name, username, email, bio, location, avatar_url, created_at FROM users WHERE id = ?"
      )
      .get(req.user.id);

    const user = toSafeUser(updatedRow, { includeEmail: true });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
