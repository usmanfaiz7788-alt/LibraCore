
const mongoose = require("mongoose");

const borrowingRecordSchema = new mongoose.Schema({
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Book",
    required: true,
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  borrowDate: {
    type: Date,
    default: Date.now,
  },
  returnDate: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ["Borrowed", "Returned"],
    default: "Borrowed",
  },
}, { timestamps: true });

module.exports = mongoose.model("BorrowingRecord", borrowingRecordSchema);
