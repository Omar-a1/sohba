const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config");
const { getDb } = require("../db");
const { HttpError } = require("./errorHandler");

function createToken(user) {
  return jwt.sign(
    {
      sub: Number(user.id),
      username: user.username,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return next(new HttpError(401, "Authentication required. Please sign in."));
  }

  const token = header.slice(7).trim();
  if (!token) {
    return next(new HttpError(401, "Authentication token is missing."));
  }

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return next(new HttpError(401, "Session expired or invalid token. Please sign in again."));
  }

  const userId = Number(payload.sub);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return next(new HttpError(401, "Invalid authentication token."));
  }

  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, full_name, username, email, bio, location, avatar_url, created_at FROM users WHERE id = ?"
    )
    .get(userId);

  if (!row) {
    return next(new HttpError(401, "Account no longer exists. Please sign in again."));
  }

  req.user = {
    id: Number(row.id),
    row,
  };
  next();
}

module.exports = {
  createToken,
  requireAuth,
};
