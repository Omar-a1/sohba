const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { PORT, CLIENT_DIST_PATH } = require("./config");
const { getDb, closeDb } = require("./db");
const { seedDatabase } = require("./seedData");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const friendRoutes = require("./routes/friends");
const { notFoundApiHandler, errorHandler } = require("./middleware/errorHandler");

// Initialize persistent SQLite database and auto-seed when empty
const db = getDb();
const seedResult = seedDatabase(db);
if (seedResult.seeded) {
  console.log(
    `[sohba] Seeded ${seedResult.usersCount} sample accounts and ${seedResult.friendshipsCount} friendships.`
  );
}

const app = express();

app.use(cors());
app.use(express.json({ limit: "64kb" }));

app.get("/api/health", (req, res) => {
  const row = getDb().prepare("SELECT COUNT(*) AS count FROM users").get();
  res.json({ ok: true, usersCount: Number(row.count) });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/friends", friendRoutes);

// JSON 404 for unknown API paths
app.use("/api", notFoundApiHandler);

// Serve built React app in production if present
const indexHtmlPath = path.join(CLIENT_DIST_PATH, "index.html");
if (fs.existsSync(indexHtmlPath)) {
  app.use(express.static(CLIENT_DIST_PATH));
  app.get("*", (req, res) => {
    res.sendFile(indexHtmlPath);
  });
}

app.use(errorHandler);

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`[sohba] Server listening on http://localhost:${PORT}`);
  });

  function shutdown(signal) {
    console.log(`[sohba] Received ${signal}, shutting down cleanly...`);
    server.close(() => {
      closeDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

module.exports = app;
