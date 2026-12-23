const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config");
const User = require("../models/User");
const { isValidObjectId } = require("../serializers");
const { HttpError } = require("./errorHandler");

function createToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      username: user.username,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

async function requireAuth(req, res, next) {
  try {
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
      return next(
        new HttpError(401, "Session expired or invalid token. Please sign in again.")
      );
    }

    const userId = typeof payload.sub === "string" ? payload.sub : String(payload.sub || "");
    if (!isValidObjectId(userId)) {
      return next(new HttpError(401, "Invalid authentication token."));
    }

    const doc = await User.findById(userId).select("-passwordHash").lean();
    if (!doc) {
      return next(
        new HttpError(401, "Account no longer exists. Please sign in again.")
      );
    }

    req.user = {
      id: String(doc._id),
      doc,
    };
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createToken,
  requireAuth,
};
