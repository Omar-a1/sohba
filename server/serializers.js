const mongoose = require("mongoose");

function toSafeUser(doc, { includeEmail = false } = {}) {
  if (!doc) return null;

  const createdAt =
    doc.createdAt instanceof Date
      ? doc.createdAt.toISOString()
      : doc.createdAt || doc.created_at || new Date().toISOString();

  const user = {
    id: String(doc._id || doc.id),
    fullName: doc.fullName || doc.full_name || "",
    username: doc.username || "",
    bio: doc.bio || "",
    location: doc.location || "",
    avatarUrl: doc.avatarUrl || doc.avatar_url || "",
    createdAt,
  };

  if (includeEmail) {
    user.email = doc.email || "";
  }

  return user;
}

function isValidObjectId(raw) {
  return typeof raw === "string" && mongoose.Types.ObjectId.isValid(raw);
}

module.exports = {
  toSafeUser,
  isValidObjectId,
};
