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

function getFollowStatus(userIdStr, mutualSet, outgoingSet, incomingSet) {
  if (mutualSet.has(userIdStr)) return "mutual";
  if (outgoingSet.has(userIdStr)) return "pending_sent";
  if (incomingSet.has(userIdStr)) return "pending_received";
  return "none";
}

router.get("/explore", async (req, res, next) => {
  try {
    const rawQ = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const rawFilter =
      typeof req.query.filter === "string"
        ? req.query.filter.trim().toLowerCase()
        : "all";
    const filter = rawFilter || "all";

    if (!["all", "friends", "discover", "requests"].includes(filter)) {
      throw new HttpError(
        400,
        "Invalid filter. Use 'all', 'friends', 'discover', or 'requests'."
      );
    }

    const [outgoingRows, incomingRows] = await Promise.all([
      Friendship.find({ user: req.user.id }).select("friend status").lean(),
      Friendship.find({ friend: req.user.id }).select("user status").lean(),
    ]);

    const mutualIds = [];
    const mutualSet = new Set();
    const outgoingSet = new Set();
    const incomingSet = new Set();
    const incomingIds = [];

    for (const row of outgoingRows) {
      const id = String(row.friend);
      if (row.status === "accepted") {
        mutualSet.add(id);
        mutualIds.push(row.friend);
      } else {
        outgoingSet.add(id);
      }
    }

    for (const row of incomingRows) {
      const id = String(row.user);
      if (row.status === "accepted") {
        if (!mutualSet.has(id)) {
          mutualSet.add(id);
          mutualIds.push(row.user);
        }
      } else {
        incomingSet.add(id);
        incomingIds.push(row.user);
      }
    }

    const connectedIds = [
      ...new Set([...mutualSet, ...outgoingSet, ...incomingSet]),
    ];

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
      query._id = { $in: mutualIds, $ne: req.user.id };
    } else if (filter === "discover") {
      query._id = { $nin: [...connectedIds, req.user.id] };
    } else if (filter === "requests") {
      query._id = { $in: incomingIds, $ne: req.user.id };
    }

    const docs = await User.find(query)
      .select("fullName username bio location avatarUrl createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    const users = docs.map((doc) => {
      const idStr = String(doc._id);
      const followStatus = getFollowStatus(
        idStr,
        mutualSet,
        outgoingSet,
        incomingSet
      );
      return {
        ...toSafeUser(doc),
        isFriend: followStatus === "mutual",
        followStatus,
      };
    });

    res.json({
      users,
      total: users.length,
      friendsCount: mutualSet.size,
      pendingIncomingCount: incomingSet.size,
      pendingOutgoingCount: outgoingSet.size,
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

    const [outgoingDoc, incomingDoc, targetFriendsCount] = await Promise.all([
      Friendship.findOne({ user: req.user.id, friend: targetId })
        .select("status")
        .lean(),
      Friendship.findOne({ user: targetId, friend: req.user.id })
        .select("status")
        .lean(),
      Friendship.countDocuments({ user: targetId, status: "accepted" }),
    ]);

    let followStatus = "none";
    if (
      (outgoingDoc && outgoingDoc.status === "accepted") ||
      (incomingDoc && incomingDoc.status === "accepted")
    ) {
      followStatus = "mutual";
    } else if (outgoingDoc && outgoingDoc.status === "pending") {
      followStatus = "pending_sent";
    } else if (incomingDoc && incomingDoc.status === "pending") {
      followStatus = "pending_received";
    }

    let mutualFriendsCount = 0;
    if (String(targetId) !== req.user.id) {
      const [myFriends, targetFriends] = await Promise.all([
        Friendship.find({ user: req.user.id, status: "accepted" })
          .select("friend")
          .lean(),
        Friendship.find({ user: targetId, status: "accepted" })
          .select("friend")
          .lean(),
      ]);
      const myFriendSet = new Set(myFriends.map((f) => String(f.friend)));
      mutualFriendsCount = targetFriends.filter((f) =>
        myFriendSet.has(String(f.friend))
      ).length;
    }

    res.json({
      user: {
        ...toSafeUser(doc),
        isFriend: followStatus === "mutual",
        followStatus,
        friendsCount: targetFriendsCount,
        mutualFriendsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
