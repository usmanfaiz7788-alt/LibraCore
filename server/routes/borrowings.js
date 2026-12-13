
const express = require("express");
const BorrowingRecord = require("../models/BorrowingRecord");
const Book = require("../models/Book");
const verifyToken = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken);

// Get borrowing records
router.get("/", async (req, res) => {
  try {
   const filter =
  req.user.role === "Admin"
    ? {}
    : { student: req.user.id };

const records = await BorrowingRecord.find(filter)
  .populate("book", "title author")
  .populate("student", "name email")
  .sort({ createdAt: -1 });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Borrow a book
router.post("/", async (req, res) => {
  try {
    const book = await Book.findById(req.body.bookId);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    if (book.status !== "Available") {
      return res.status(400).json({ message: "Book is not available" });
    }

    book.status = "Borrowed";
    await book.save();

    const record = await BorrowingRecord.create({
      book: book._id,
      student: req.user.id,
    });

    const savedRecord = await record.populate([
      { path: "book", select: "title author" },
      { path: "student", select: "name email" },
    ]);
const io = req.app.get("io");
io.emit("borrowingUpdated");
    res.status(201).json(savedRecord);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Return a book
router.put("/:id/return", async (req, res) => {
  try {
    const record = await BorrowingRecord.findById(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Borrowing record not found" });
    }

    if (record.status === "Returned") {
      return res.status(400).json({ message: "Book already returned" });
    }

    if (
      req.user.role !== "Admin" &&
      record.student.toString() !== req.user.id
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    record.status = "Returned";
    record.returnDate = new Date();
    await record.save();

    await Book.findByIdAndUpdate(record.book, {
      status: "Available",
    });
const io = req.app.get("io");
io.emit("borrowingUpdated");
    res.json({ message: "Book returned successfully", record });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
