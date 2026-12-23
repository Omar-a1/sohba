const MAX_AVATAR_URL_LENGTH = 1000;
const USERNAME_REGEX = /^[a-z0-9_.-]{3,32}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeUsername(value) {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase();
}

function isValidUsername(username) {
  return USERNAME_REGEX.test(username);
}

function normalizeEmail(value) {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase();
}

function isValidEmail(email) {
  return email.length <= 254 && EMAIL_REGEX.test(email);
}

function sanitizeText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

/**
 * Validates avatarUrl: allows empty string "" (or null) or a valid http/https URL
 * up to 1000 characters. Rejects javascript:, data:, file:, malformed URLs, etc.
 * Returns { valid: true, value } or { valid: false, error }.
 */
function validateAvatarUrl(raw) {
  if (raw === undefined || raw === null) {
    return { valid: true, value: "" };
  }
  if (typeof raw !== "string") {
    return { valid: false, error: "Avatar URL must be a text string." };
  }

  const trimmed = raw.trim();
  if (trimmed === "") {
    return { valid: true, value: "" };
  }

  if (trimmed.length > MAX_AVATAR_URL_LENGTH) {
    return {
      valid: false,
      error: `Avatar URL must be ${MAX_AVATAR_URL_LENGTH} characters or fewer.`,
    };
  }

  // Reject whitespace or control characters inside URLs
  if (/[\s\u0000-\u001F\u007F]/.test(trimmed)) {
    return { valid: false, error: "Avatar URL cannot contain spaces or control characters." };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Avatar URL must be a valid http:// or https:// web address.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Avatar URL must start with http:// or https://.",
    };
  }

  if (!parsed.hostname) {
    return {
      valid: false,
      error: "Avatar URL must include a valid host.",
    };
  }

  return { valid: true, value: trimmed };
}

function escapeLikePattern(text) {
  return text.replace(/[\\%_]/g, "\\$&");
}

module.exports = {
  MAX_AVATAR_URL_LENGTH,
  normalizeUsername,
  isValidUsername,
  normalizeEmail,
  isValidEmail,
  sanitizeText,
  validateAvatarUrl,
  escapeLikePattern,
};
