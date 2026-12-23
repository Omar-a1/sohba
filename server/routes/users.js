const express = require("express");
const { getDb } = require("../db");
const { escapeLikePattern } = require("../validators");
const { toSafeUser, parsePositiveInt } = require("../serializers");
const { requireAuth } = require("../middleware/auth");
const { HttpError } = require("../middleware/errorHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/explore", (req, res, next) => {
  try {
    const db = getDb();
    const rawQ = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const rawFilter =
      typeof req.query.filter === "string"
        ? req.query.filter.trim().toLowerCase()
        : "all";
    const filter = rawFilter || "all";

    if (!["all", "friends", "discover"].includes(filter)) {
      throw new HttpError(400, "Invalid filter. Use 'all', 'friends', or 'discover'.");
    }

    const conditions = ["u.id != ?"];
    const params = [req.user.id, req.user.id];

    if (rawQ) {
      const pattern = `%${escapeLikePattern(rawQ.toLowerCase())}%`;
      conditions.push(
        "(LOWER(u.full_name) LIKE ? ESCAPE '\\' OR LOWER(u.username) LIKE ? ESCAPE '\\' OR LOWER(u.bio) LIKE ? ESCAPE '\\' OR LOWER(u.location) LIKE ? ESCAPE '\\')"
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    if (filter === "friends") {
      conditions.push("f.id IS NOT NULL");
    } else if (filter === "discover") {
      conditions.push("f.id IS NULL");
    }

    const rows = db
      .prepare(
        `SELECT
           u.id, u.full_name, u.username, u.bio, u.location, u.avatar_url, u.created_at,
           CASE WHEN f.id IS NOT NULL THEN 1 ELSE 0 END AS is_friend
         FROM users u
         LEFT JOIN friendships f
           ON f.user_id = ? AND f.friend_id = u.id
         WHERE ${conditions.join(" AND ")}
         ORDER BY u.created_at DESC, u.id DESC`
      )
      .all(...params);

    const friendsCountRow = db
      .prepare("SELECT COUNT(*) AS count FROM friendships WHERE user_id = ?")
      .get(req.user.id);

    const users = rows.map((row) => ({
      ...toSafeUser(row),
      isFriend: Boolean(row.is_friend),
    }));

    res.json({
      users,
      total: users.length,
      friendsCount: Number(friendsCountRow.count),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", (req, res, next) => {
  try {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId) {
      throw new HttpError(400, "Invalid user ID.");
    }

    const db = getDb();
    const row = db
      .prepare(
        `SELECT
           u.id, u.full_name, u.username, u.bio, u.location, u.avatar_url, u.created_at,
           CASE WHEN f.id IS NOT NULL THEN 1 ELSE 0 END AS is_friend
         FROM users u
         LEFT JOIN friendships f
           ON f.user_id = ? AND f.friend_id = u.id
         WHERE u.id = ?`
      )
      .get(req.user.id, targetId);

    if (!row) {
      throw new HttpError(404, "User not found.");
    }

    const targetFriendsCountRow = db
      .prepare("SELECT COUNT(*) AS count FROM friendships WHERE user_id = ?")
      .get(targetId);

    let mutualFriendsCount = 0;
    if (targetId !== req.user.id) {
      const mutualRow = db
        .prepare(
          `SELECT COUNT(*) AS count
           FROM friendships f1
           INNER JOIN friendships f2 ON f1.friend_id = f2.friend_id
           WHERE f1.user_id = ? AND f2.user_id = ?`
        )
        .get(req.user.id, targetId);
      mutualFriendsCount = Number(mutualRow.count);
    }

    res.json({
      user: {
        ...toSafeUser(row),
        isFriend: Boolean(row.is_friend),
        friendsCount: Number(targetFriendsCountRow.count),
        mutualFriendsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
