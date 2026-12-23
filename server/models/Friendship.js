const mongoose = require("mongoose");

const friendshipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    friend: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: false },
  }
);

friendshipSchema.index({ user: 1, friend: 1 }, { unique: true });

module.exports =
  mongoose.models.Friendship || mongoose.model("Friendship", friendshipSchema);
