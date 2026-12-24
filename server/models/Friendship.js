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
    status: {
      type: String,
      enum: ["pending", "accepted"],
      default: "pending",
      index: true,
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

friendshipSchema.index({ user: 1, friend: 1 }, { unique: true });
friendshipSchema.index({ friend: 1, status: 1 });

module.exports =
  mongoose.models.Friendship || mongoose.model("Friendship", friendshipSchema);
