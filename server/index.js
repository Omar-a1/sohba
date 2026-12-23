const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { PORT, CLIENT_DIST_PATH } = require("./config");
const { connectDb, closeDb } = require("./db");
const User = require("./models/User");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const friendRoutes = require("./routes/friends");
const { notFoundApiHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "64kb" }));

// Ensure MongoDB is connected on every API request (Vercel serverless friendly)
app.use("/api", async (req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (err) {
    next(err);
  }
});

app.get("/api/health", async (req, res, next) => {
  try {
    const usersCount = await User.countDocuments();
    res.json({ ok: true, database: "mongodb", usersCount });
  } catch (err) {
    next(err);
  }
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
  connectDb()
    .then(() => {
      console.log("[sohba] Connected to MongoDB.");
      const server = app.listen(PORT, () => {
        console.log(`[sohba] Server listening on http://localhost:${PORT}`);
      });

      function shutdown(signal) {
        console.log(`[sohba] Received ${signal}, shutting down cleanly...`);
        server.close(async () => {
          await closeDb();
          process.exit(0);
        });
        setTimeout(() => process.exit(1), 5000).unref();
      }

      process.on("SIGINT", () => shutdown("SIGINT"));
      process.on("SIGTERM", () => shutdown("SIGTERM"));
    })
    .catch((err) => {
      console.error("[sohba] Failed to connect to MongoDB:", err.message);
      process.exit(1);
    });
}

module.exports = app;
