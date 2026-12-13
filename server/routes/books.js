const express = require("express");
const Book = require("../models/book");
const BorrowingRecord = require("../models/BorrowingRecord");
const verifyToken = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken);
const requireAdmin = (req, res, next) => {
  if (req.user.role !== "Admin") {
    return res.status(403).json({
      message: "Admin access required",
    });
  }

  next();
};

// Get all books
router.get("/", async (req, res) => {
  try {
    const books = await Book.find().sort({ createdAt: -1 });
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add a book
router.post("/", requireAdmin, async (req, res) => {
  try {
    const book = await Book.create(req.body);
    const io = req.app.get("io");
io.emit("booksUpdated");
    res.status(201).json(book);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update a book
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const book = await Book.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
const io = req.app.get("io");
io.emit("booksUpdated");
    res.json(book);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete a book
// Delete a book
router.delete("/:id", requireAdmin, async (req, res) => {
      console.log("DELETE BOOK ROUTE REACHED");
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    const activeRecord = await BorrowingRecord.findOne({
      book: book._id,
      status: "Borrowed",
    });

   if (activeRecord) {
  console.log("Delete blocked: book has an active borrowing record");

  return res.status(400).json({
    message: "Cannot delete a book that is currently borrowed",
  });
}
    await Book.findByIdAndDelete(req.params.id);

    const io = req.app.get("io");
    io.emit("booksUpdated");

    res.json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;