const express = require("express");
const User = require("../models/User");
const Friendship = require("../models/Friendship");
const { toSafeUser, isValidObjectId } = require("../serializers");
const { requireAuth } = require("../middleware/auth");
const { HttpError } = require("../middleware/errorHandler");

const router = express.Router();

router.use(requireAuth);

function toIso(value) {
  return value instanceof Date ? value.toISOString() : value;
}

async function getCounts(userId) {
  const [friendsCount, pendingIncomingCount, pendingOutgoingCount] =
    await Promise.all([
      Friendship.countDocuments({ user: userId, status: "accepted" }),
      Friendship.countDocuments({ friend: userId, status: "pending" }),
      Friendship.countDocuments({ user: userId, status: "pending" }),
    ]);

  return { friendsCount, pendingIncomingCount, pendingOutgoingCount };
}

router.get("/", async (req, res, next) => {
  try {
    const rawQ =
      typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";

    const [rows, counts] = await Promise.all([
      Friendship.find({ user: req.user.id, status: "accepted" })
        .sort({ createdAt: -1, _id: -1 })
        .populate("friend", "fullName username bio location avatarUrl createdAt")
        .lean(),
      getCounts(req.user.id),
    ]);

    let friends = rows
      .filter((row) => row.friend)
      .map((row) => ({
        ...toSafeUser(row.friend),
        isFriend: true,
        followStatus: "mutual",
        friendsSince: toIso(row.updatedAt || row.createdAt),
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
      pendingIncomingCount: counts.pendingIncomingCount,
      pendingOutgoingCount: counts.pendingOutgoingCount,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/requests", async (req, res, next) => {
  try {
    const [incomingRows, outgoingRows] = await Promise.all([
      Friendship.find({ friend: req.user.id, status: "pending" })
        .sort({ createdAt: -1, _id: -1 })
        .populate("user", "fullName username bio location avatarUrl createdAt")
        .lean(),
      Friendship.find({ user: req.user.id, status: "pending" })
        .sort({ createdAt: -1, _id: -1 })
        .populate("friend", "fullName username bio location avatarUrl createdAt")
        .lean(),
    ]);

    const incoming = incomingRows
      .filter((row) => row.user)
      .map((row) => ({
        ...toSafeUser(row.user),
        isFriend: false,
        followStatus: "pending_received",
        requestedAt: toIso(row.createdAt),
      }));

    const outgoing = outgoingRows
      .filter((row) => row.friend)
      .map((row) => ({
        ...toSafeUser(row.friend),
        isFriend: false,
        followStatus: "pending_sent",
        requestedAt: toIso(row.createdAt),
      }));

    res.json({
      hasIncoming: incoming.length > 0,
      incomingCount: incoming.length,
      outgoingCount: outgoing.length,
      incoming,
      outgoing,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/:friendId/accept", async (req, res, next) => {
  try {
    const friendId = req.params.friendId;
    if (!isValidObjectId(friendId)) {
      throw new HttpError(400, "Invalid user ID.");
    }

    if (String(friendId) === req.user.id) {
      throw new HttpError(400, "Invalid follow request.");
    }

    const incoming = await Friendship.findOne({
      user: friendId,
      friend: req.user.id,
      status: "pending",
    });

    if (!incoming) {
      throw new HttpError(404, "No pending follow request from this user.");
    }

    const targetUser = await User.findById(friendId)
      .select("fullName username bio location avatarUrl createdAt")
      .lean();

    if (!targetUser) {
      await Friendship.deleteOne({ _id: incoming._id });
      throw new HttpError(404, "User not found.");
    }

    incoming.status = "accepted";
    await Promise.all([
      incoming.save(),
      Friendship.findOneAndUpdate(
        { user: req.user.id, friend: friendId },
        { $set: { status: "accepted" } },
        { upsert: true, new: true }
      ),
    ]);

    const counts = await getCounts(req.user.id);

    res.json({
      followStatus: "mutual",
      friend: {
        ...toSafeUser(targetUser),
        isFriend: true,
        followStatus: "mutual",
        friendsSince: toIso(incoming.updatedAt || incoming.createdAt),
      },
      friendsCount: counts.friendsCount,
      pendingIncomingCount: counts.pendingIncomingCount,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/:friendId/decline", async (req, res, next) => {
  try {
    const friendId = req.params.friendId;
    if (!isValidObjectId(friendId)) {
      throw new HttpError(400, "Invalid user ID.");
    }

    await Friendship.deleteOne({
      user: friendId,
      friend: req.user.id,
      status: "pending",
    });

    const counts = await getCounts(req.user.id);

    res.json({
      declinedId: friendId,
      followStatus: "none",
      friendsCount: counts.friendsCount,
      pendingIncomingCount: counts.pendingIncomingCount,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/:friendId", async (req, res, next) => {
  try {
    const friendId = req.params.friendId;
    if (!isValidObjectId(friendId)) {
      throw new HttpError(400, "Invalid user ID.");
    }

    if (String(friendId) === req.user.id) {
      throw new HttpError(400, "You cannot follow yourself.");
    }

    const targetUser = await User.findById(friendId)
      .select("fullName username bio location avatarUrl createdAt")
      .lean();

    if (!targetUser) {
      throw new HttpError(404, "User not found.");
    }

    const [outgoing, incoming] = await Promise.all([
      Friendship.findOne({ user: req.user.id, friend: friendId }),
      Friendship.findOne({ user: friendId, friend: req.user.id }),
    ]);

    // Already mutual
    if (
      (outgoing && outgoing.status === "accepted") ||
      (incoming && incoming.status === "accepted")
    ) {
      const counts = await getCounts(req.user.id);
      return res.json({
        followStatus: "mutual",
        friend: {
          ...toSafeUser(targetUser),
          isFriend: true,
          followStatus: "mutual",
          friendsSince: toIso(
            (outgoing && (outgoing.updatedAt || outgoing.createdAt)) ||
              (incoming && (incoming.updatedAt || incoming.createdAt))
          ),
        },
        friendsCount: counts.friendsCount,
        pendingIncomingCount: counts.pendingIncomingCount,
      });
    }

    // Other user already sent a follow request -> follow back & approve both!
    if (incoming && incoming.status === "pending") {
      incoming.status = "accepted";
      const [savedIncoming, savedOutgoing] = await Promise.all([
        incoming.save(),
        Friendship.findOneAndUpdate(
          { user: req.user.id, friend: friendId },
          { $set: { status: "accepted" } },
          { upsert: true, new: true }
        ).lean(),
      ]);

      const counts = await getCounts(req.user.id);

      return res.json({
        followStatus: "mutual",
        friend: {
          ...toSafeUser(targetUser),
          isFriend: true,
          followStatus: "mutual",
          friendsSince: toIso(
            savedOutgoing.updatedAt ||
              savedIncoming.updatedAt ||
              savedIncoming.createdAt
          ),
        },
        friendsCount: counts.friendsCount,
        pendingIncomingCount: counts.pendingIncomingCount,
      });
    }

    // Already sent a pending request
    if (outgoing && outgoing.status === "pending") {
      const counts = await getCounts(req.user.id);
      return res.json({
        followStatus: "pending_sent",
        friend: {
          ...toSafeUser(targetUser),
          isFriend: false,
          followStatus: "pending_sent",
          requestedAt: toIso(outgoing.createdAt),
        },
        friendsCount: counts.friendsCount,
        pendingIncomingCount: counts.pendingIncomingCount,
      });
    }

    // Create new pending follow request
    const created = await Friendship.findOneAndUpdate(
      { user: req.user.id, friend: friendId },
      { $setOnInsert: { user: req.user.id, friend: friendId, status: "pending" } },
      { upsert: true, new: true }
    ).lean();

    const counts = await getCounts(req.user.id);

    res.status(201).json({
      followStatus: "pending_sent",
      friend: {
        ...toSafeUser(targetUser),
        isFriend: false,
        followStatus: "pending_sent",
        requestedAt: toIso(created.createdAt),
      },
      friendsCount: counts.friendsCount,
      pendingIncomingCount: counts.pendingIncomingCount,
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:friendId", async (req, res, next) => {
  try {
    const friendId = req.params.friendId;
    if (!isValidObjectId(friendId)) {
      throw new HttpError(400, "Invalid user ID.");
    }

    await Friendship.deleteMany({
      $or: [
        { user: req.user.id, friend: friendId },
        { user: friendId, friend: req.user.id },
      ],
    });

    const counts = await getCounts(req.user.id);

    res.json({
      removedId: friendId,
      followStatus: "none",
      friendsCount: counts.friendsCount,
      pendingIncomingCount: counts.pendingIncomingCount,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
