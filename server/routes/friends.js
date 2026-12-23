const express = require("express");
const { getDb } = require("../db");
const { escapeLikePattern } = require("../validators");
const { toSafeUser, parsePositiveInt } = require("../serializers");
const { requireAuth } = require("../middleware/auth");
const { HttpError } = require("../middleware/errorHandler");

const router = express.Router();

router.use(requireAuth);

function getFriendsCount(db, userId) {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM friendships WHERE user_id = ?")
    .get(userId);
  return Number(row.count);
}

router.get("/", (req, res, next) => {
  try {
    const db = getDb();
    const rawQ = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const conditions = ["f.user_id = ?"];
    const params = [req.user.id];

    if (rawQ) {
      const pattern = `%${escapeLikePattern(rawQ.toLowerCase())}%`;
      conditions.push(
        "(LOWER(u.full_name) LIKE ? ESCAPE '\\' OR LOWER(u.username) LIKE ? ESCAPE '\\' OR LOWER(u.bio) LIKE ? ESCAPE '\\' OR LOWER(u.location) LIKE ? ESCAPE '\\')"
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    const rows = db
      .prepare(
        `SELECT
           u.id, u.full_name, u.username, u.bio, u.location, u.avatar_url, u.created_at,
           f.created_at AS friends_since
         FROM friendships f
         INNER JOIN users u ON u.id = f.friend_id
         WHERE ${conditions.join(" AND ")}
         ORDER BY f.created_at DESC, f.id DESC`
      )
      .all(...params);

    const friends = rows.map((row) => ({
      ...toSafeUser(row),
      isFriend: true,
      friendsSince: row.friends_since,
    }));

    res.json({
      friends,
      total: friends.length,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/:friendId", (req, res, next) => {
  try {
    const friendId = parsePositiveInt(req.params.friendId);
    if (!friendId) {
      throw new HttpError(400, "Invalid friend user ID.");
    }

    if (friendId === req.user.id) {
      throw new HttpError(400, "You cannot add yourself as a friend.");
    }

    const db = getDb();
    const targetUser = db
      .prepare(
        "SELECT id, full_name, username, bio, location, avatar_url, created_at FROM users WHERE id = ?"
      )
      .get(friendId);

    if (!targetUser) {
      throw new HttpError(404, "User not found.");
    }

    const now = new Date().toISOString();
    db.prepare(
      `INSERT OR IGNORE INTO friendships (user_id, friend_id, created_at)
       VALUES (?, ?, ?)`
    ).run(req.user.id, friendId, now);

    const friendship = db
      .prepare(
        "SELECT created_at FROM friendships WHERE user_id = ? AND friend_id = ?"
      )
      .get(req.user.id, friendId);

    const friendsCount = getFriendsCount(db, req.user.id);

    res.status(201).json({
      friend: {
        ...toSafeUser(targetUser),
        isFriend: true,
        friendsSince: friendship.created_at,
      },
      friendsCount,
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:friendId", (req, res, next) => {
  try {
    const friendId = parsePositiveInt(req.params.friendId);
    if (!friendId) {
      throw new HttpError(400, "Invalid friend user ID.");
    }

    const db = getDb();
    db.prepare(
      "DELETE FROM friendships WHERE user_id = ? AND friend_id = ?"
    ).run(req.user.id, friendId);

    const friendsCount = getFriendsCount(db, req.user.id);

    res.json({
      removedId: friendId,
      friendsCount,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
