const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema({
  player: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  match: {
    type: String,
    required: true
  },

  teamName: String,

  squadIds: [String],   // ✅ 4 player IDs

  phone: String,
  playerUpi: String,
  screenshot: String,

  status: {
    type: String,
    default: "pending"
  },

  roomID: String,
  roomPassword: String,
  matchDate: String,
  matchTime: String

}, { timestamps: true });

module.exports = mongoose.model("Registration", registrationSchema);