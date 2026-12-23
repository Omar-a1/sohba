const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });

const ROOT_DIR = path.resolve(__dirname, "..");
const DEFAULT_DB_PATH = process.env.VERCEL
  ? path.join("/tmp", "sohba.db")
  : path.join(__dirname, "data", "sohba.db");

function resolvePath(inputPath, fallback) {
  if (!inputPath || typeof inputPath !== "string") return fallback;
  return path.isAbsolute(inputPath)
    ? inputPath
    : path.resolve(ROOT_DIR, inputPath);
}

const DB_PATH = resolvePath(process.env.DB_PATH, DEFAULT_DB_PATH);
const SECRET_FILE_PATH = path.join(path.dirname(DB_PATH), ".jwt_secret");

function resolveJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET.trim();
  }

  fs.mkdirSync(path.dirname(SECRET_FILE_PATH), { recursive: true });
  if (fs.existsSync(SECRET_FILE_PATH)) {
    const saved = fs.readFileSync(SECRET_FILE_PATH, "utf8").trim();
    if (saved.length >= 32) return saved;
  }

  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_FILE_PATH, generated, { mode: 0o600 });
  return generated;
}

module.exports = {
  ROOT_DIR,
  PORT: Number(process.env.PORT) || 5000,
  JWT_SECRET: resolveJwtSecret(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  BCRYPT_ROUNDS: 10,
  DB_PATH,
  CLIENT_DIST_PATH: path.join(ROOT_DIR, "client", "dist"),
};
