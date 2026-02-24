const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  player: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  match: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Match"
  },
  amount: Number,
  paymentId: String,
  status: String
}, { timestamps: true });

module.exports = mongoose.model("Payment", paymentSchema);