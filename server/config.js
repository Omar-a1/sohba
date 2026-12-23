const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });

const ROOT_DIR = path.resolve(__dirname, "..");
const SECRET_DIR = process.env.VERCEL
  ? "/tmp"
  : path.join(__dirname, "data");
const SECRET_FILE_PATH = path.join(SECRET_DIR, ".jwt_secret");

function resolveJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET.trim();
  }

  try {
    fs.mkdirSync(path.dirname(SECRET_FILE_PATH), { recursive: true });
    if (fs.existsSync(SECRET_FILE_PATH)) {
      const saved = fs.readFileSync(SECRET_FILE_PATH, "utf8").trim();
      if (saved.length >= 32) return saved;
    }

    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(SECRET_FILE_PATH, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString("hex");
  }
}

module.exports = {
  ROOT_DIR,
  PORT: Number(process.env.PORT) || 5000,
  JWT_SECRET: resolveJwtSecret(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  BCRYPT_ROUNDS: 10,
  MONGODB_URI: (process.env.MONGODB_URI || "").trim(),
  MONGODB_USERNAME: (process.env.MONGODB_USERNAME || "").trim(),
  MONGODB_PASSWORD: process.env.MONGODB_PASSWORD || "",
  CLIENT_DIST_PATH: path.join(ROOT_DIR, "client", "dist"),
};
