const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
require("dotenv").config();

const Registration = require("./models/Registration");
const Match = require("./models/Match");
const User = require("./models/User");
const auth = require("./middleware/auth");

const app = express();

// =====================================
// Middleware
// =====================================
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve frontend
app.use(express.static(path.resolve(__dirname, "../public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

// =====================================
// MongoDB Connection
// =====================================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log("Mongo Error:", err));


// =====================================
// REGISTER
// =====================================
app.post("/api/register", async (req, res) => {
  try {

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role: "player"
    });

    await newUser.save();

    res.json({ message: "User registered successfully" });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// =====================================
// LOGIN
// =====================================
app.post("/api/login", async (req, res) => {
  try {

    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});


// =====================================
// JOIN MATCH (SQUAD VERSION)
// =====================================
app.post("/api/join-match", auth, async (req, res) => {
  try {

    const { matchId, teamName, squadIds, phone, playerUpi, screenshot } = req.body;

    if (!matchId || !teamName || !squadIds || squadIds.length !== 4) {
      return res.status(400).json({ message: "Invalid squad data" });
    }

    const alreadyJoined = await Registration.findOne({
      player: req.user.id,
      match: matchId
    });

    if (alreadyJoined) {
      return res.status(400).json({ message: "You already joined this match" });
    }

    const registration = new Registration({
      player: req.user.id,
      match: matchId,
      teamName,
      squadIds,
      phone,
      playerUpi,
      screenshot,            // ✅ NOW SAVING IMAGE
      status: "pending",
      roomID: "",
      roomPassword: "",
      matchDate: "",
      matchTime: ""
    });

    await registration.save();

    res.json({ message: "Squad registered successfully" });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// =====================================
// MY REGISTRATIONS
// =====================================
app.get("/api/my-registrations", auth, async (req, res) => {
  try {

    const registrations = await Registration.find({
      player: req.user.id
    })
    .populate("player", "name email")
    .lean();

    const matches = await Match.find().lean();

    const result = registrations.map(reg => {
      const matchDetails = matches.find(m => m.matchId === reg.match);
      return {
        ...reg,
        match: matchDetails || null
      };
    });

    res.json(result);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// =====================================
// ADMIN - GET ALL REGISTRATIONS
// =====================================
app.get("/api/admin/registrations", auth, async (req, res) => {
  try {

    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const registrations = await Registration.find()
      .populate("player", "name email")
      .lean();

    const matches = await Match.find().lean();

    const result = registrations.map(reg => {
      const matchDetails = matches.find(m => m.matchId === reg.match);
      return {
        ...reg,
        match: matchDetails || null
      };
    });

    res.json(result);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// =====================================
// ADMIN - APPROVE SQUAD
// =====================================
app.put("/api/admin/approve/:id", auth, async (req, res) => {
  try {

    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { matchDate, matchTime, roomId, roomPassword } = req.body;

    const updated = await Registration.findByIdAndUpdate(
      req.params.id,
      {
        status: "approved",
        matchDate,
        matchTime,
        roomID: roomId,
        roomPassword
      },
      { returnDocument: "after" }
    );

    res.json(updated);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// =====================================
// START SERVER
// =====================================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
// =====================================
// GET REMAINING SLOTS
// =====================================
app.get("/api/match-slots/:matchId", async (req, res) => {
  try {

    const { matchId } = req.params;

    const TOTAL_SLOTS = 12; // change if needed

    const count = await Registration.countDocuments({
      match: matchId
    });

    const remaining = TOTAL_SLOTS - count;

    res.json({
      total: TOTAL_SLOTS,
      registered: count,
      remaining: remaining > 0 ? remaining : 0
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});