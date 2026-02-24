const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema({
  matchId: {
    type: Number,
    required: true,
    unique: true
  },
  game: String,
  date: Number,
  time: Number,
  entryFee: Number,
  prizePool: Number,
  roomId: Number,
  roomPassword: String,
  status: {
    type: String,
    default: "upcoming"
  }
}, { timestamps: true });

module.exports = mongoose.model("Match", matchSchema);