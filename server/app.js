
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
}));

app.use(express.json());

let connectionPromise;

const connectDB = async (req, res, next) => {
  try {
    if (!connectionPromise) {
      connectionPromise = mongoose.connect(process.env.MONGO_URI)
        .catch((error) => {
          connectionPromise = null;
          throw error;
        });
    }

    await connectionPromise;
    next();
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    res.status(500).json({ message: "Database connection failed" });
  }
};

app.use(connectDB);

app.get("/", (req, res) => {
  res.json({ message: "LibraCore API is running" });
});

app.use("/api/books", require("./routes/books"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/borrowings", require("./routes/borrowings"));

module.exports = app;
