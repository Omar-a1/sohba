const express = require("express");
const User = require("../models/User");
const Friendship = require("../models/Friendship");
const { toSafeUser, isValidObjectId } = require("../serializers");
const { requireAuth } = require("../middleware/auth");
const { HttpError } = require("../middleware/errorHandler");

const router = express.Router();

router.use(requireAuth);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.get("/explore", async (req, res, next) => {
  try {
    const rawQ = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const rawFilter =
      typeof req.query.filter === "string"
        ? req.query.filter.trim().toLowerCase()
        : "all";
    const filter = rawFilter || "all";

    if (!["all", "friends", "discover"].includes(filter)) {
      throw new HttpError(400, "Invalid filter. Use 'all', 'friends', or 'discover'.");
    }

    const friendships = await Friendship.find({ user: req.user.id })
      .select("friend")
      .lean();
    const friendIds = friendships.map((f) => f.friend);
    const friendIdSet = new Set(friendIds.map((id) => String(id)));

    const query = { _id: { $ne: req.user.id } };

    if (rawQ) {
      const regex = new RegExp(escapeRegex(rawQ), "i");
      query.$or = [
        { fullName: regex },
        { username: regex },
        { bio: regex },
        { location: regex },
      ];
    }

    if (filter === "friends") {
      query._id = { $in: friendIds, $ne: req.user.id };
    } else if (filter === "discover") {
      query._id = { $nin: [...friendIds, req.user.id] };
    }

    const docs = await User.find(query)
      .select("fullName username bio location avatarUrl createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    const users = docs.map((doc) => ({
      ...toSafeUser(doc),
      isFriend: friendIdSet.has(String(doc._id)),
    }));

    res.json({
      users,
      total: users.length,
      friendsCount: friendIds.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const targetId = req.params.id;
    if (!isValidObjectId(targetId)) {
      throw new HttpError(400, "Invalid user ID.");
    }

    const doc = await User.findById(targetId)
      .select("fullName username bio location avatarUrl createdAt")
      .lean();

    if (!doc) {
      throw new HttpError(404, "User not found.");
    }

    const [isFriendDoc, targetFriendsCount] = await Promise.all([
      Friendship.exists({ user: req.user.id, friend: targetId }),
      Friendship.countDocuments({ user: targetId }),
    ]);

    let mutualFriendsCount = 0;
    if (String(targetId) !== req.user.id) {
      const [myFriends, targetFriends] = await Promise.all([
        Friendship.find({ user: req.user.id }).select("friend").lean(),
        Friendship.find({ user: targetId }).select("friend").lean(),
      ]);
      const myFriendSet = new Set(myFriends.map((f) => String(f.friend)));
      mutualFriendsCount = targetFriends.filter((f) =>
        myFriendSet.has(String(f.friend))
      ).length;
    }

    res.json({
      user: {
        ...toSafeUser(doc),
        isFriend: Boolean(isFriendDoc),
        friendsCount: targetFriendsCount,
        mutualFriendsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
