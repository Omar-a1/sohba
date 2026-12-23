const express = require("express");
const User = require("../models/User");
const Friendship = require("../models/Friendship");
const { toSafeUser, isValidObjectId } = require("../serializers");
const { requireAuth } = require("../middleware/auth");
const { HttpError } = require("../middleware/errorHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const rawQ = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";

    const rows = await Friendship.find({ user: req.user.id })
      .sort({ createdAt: -1, _id: -1 })
      .populate("friend", "fullName username bio location avatarUrl createdAt")
      .lean();

    let friends = rows
      .filter((row) => row.friend)
      .map((row) => ({
        ...toSafeUser(row.friend),
        isFriend: true,
        friendsSince:
          row.createdAt instanceof Date
            ? row.createdAt.toISOString()
            : row.createdAt,
      }));

    if (rawQ) {
      friends = friends.filter(
        (f) =>
          f.fullName.toLowerCase().includes(rawQ) ||
          f.username.toLowerCase().includes(rawQ) ||
          f.bio.toLowerCase().includes(rawQ) ||
          f.location.toLowerCase().includes(rawQ)
      );
    }

    res.json({
      friends,
      total: friends.length,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/:friendId", async (req, res, next) => {
  try {
    const friendId = req.params.friendId;
    if (!isValidObjectId(friendId)) {
      throw new HttpError(400, "Invalid friend user ID.");
    }

    if (String(friendId) === req.user.id) {
      throw new HttpError(400, "You cannot add yourself as a friend.");
    }

    const targetUser = await User.findById(friendId)
      .select("fullName username bio location avatarUrl createdAt")
      .lean();

    if (!targetUser) {
      throw new HttpError(404, "User not found.");
    }

    const friendship = await Friendship.findOneAndUpdate(
      { user: req.user.id, friend: friendId },
      { $setOnInsert: { user: req.user.id, friend: friendId } },
      { upsert: true, new: true }
    ).lean();

    const friendsCount = await Friendship.countDocuments({ user: req.user.id });

    res.status(201).json({
      friend: {
        ...toSafeUser(targetUser),
        isFriend: true,
        friendsSince:
          friendship.createdAt instanceof Date
            ? friendship.createdAt.toISOString()
            : friendship.createdAt,
      },
      friendsCount,
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:friendId", async (req, res, next) => {
  try {
    const friendId = req.params.friendId;
    if (!isValidObjectId(friendId)) {
      throw new HttpError(400, "Invalid friend user ID.");
    }

    await Friendship.deleteOne({ user: req.user.id, friend: friendId });
    const friendsCount = await Friendship.countDocuments({ user: req.user.id });

    res.json({
      removedId: friendId,
      friendsCount,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
