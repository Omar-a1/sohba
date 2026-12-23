function toSafeUser(row, options = {}) {
  const { includeEmail = false } = options;
  if (!row) return null;

  const user = {
    id: Number(row.id),
    fullName: row.full_name,
    username: row.username,
    bio: row.bio || "",
    location: row.location || "",
    avatarUrl: row.avatar_url || "",
    createdAt: row.created_at,
  };

  if (includeEmail) {
    user.email = row.email;
  }

  return user;
}

function parsePositiveInt(raw) {
  if (typeof raw === "number") {
    return Number.isInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw !== "string") return null;
  if (!/^\d+$/.test(raw.trim())) return null;
  const num = Number(raw.trim());
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

module.exports = {
  toSafeUser,
  parsePositiveInt,
};
