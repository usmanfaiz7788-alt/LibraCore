
const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("jsonwebtoken");

jest.mock("../models/book", () => ({
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
}));

jest.mock("../models/borrowingrecord", () => ({
  find: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
}));

const Book = require("../models/book");
const BorrowingRecord = require("../models/borrowingrecord");
const borrowingsRouter = require("../routes/borrowings");

const app = express();

app.use(express.json());
app.set("io", { emit: jest.fn() });
app.use("/api/borrowings", borrowingsRouter);

describe("Borrowing API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should reject users without a token", async () => {
    const response = await request(app).get("/api/borrowings");

    expect(response.status).toBe(401);
  });

  test("should allow students to view their borrowing records", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    const query = {
      populate: jest.fn(),
      sort: jest.fn().mockResolvedValue([]),
    };

    query.populate.mockReturnValue(query);

    BorrowingRecord.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/borrowings")
      .set("Authorization", "Bearer student-token");

    expect(response.status).toBe(200);
    expect(BorrowingRecord.find).toHaveBeenCalledWith({
      student: "student-1",
    });
  });

  test("should allow admins to view all borrowing records", async () => {
    jwt.verify.mockReturnValue({
      id: "admin-1",
      role: "Admin",
    });

    const query = {
      populate: jest.fn(),
      sort: jest.fn().mockResolvedValue([]),
    };

    query.populate.mockReturnValue(query);

    BorrowingRecord.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/borrowings")
      .set("Authorization", "Bearer admin-token");

    expect(response.status).toBe(200);
    expect(BorrowingRecord.find).toHaveBeenCalledWith({});
  });

  test("should reject borrowing a book that does not exist", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    Book.findById.mockResolvedValue(null);

    const response = await request(app)
      .post("/api/borrowings")
      .set("Authorization", "Bearer student-token")
      .send({ bookId: "missing-book" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Book not found");
  });

  test("should reject borrowing an unavailable book", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    Book.findById.mockResolvedValue({
      _id: "book-1",
      status: "Borrowed",
    });

    const response = await request(app)
      .post("/api/borrowings")
      .set("Authorization", "Bearer student-token")
      .send({ bookId: "book-1" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Book is not available");
  });

  test("should allow a student to borrow an available book", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    const book = {
      _id: "book-1",
      status: "Available",
      save: jest.fn().mockResolvedValue(true),
    };

    Book.findById.mockResolvedValue(book);

    const savedRecord = {
      populate: jest.fn().mockResolvedValue({
        _id: "record-1",
        status: "Borrowed",
      }),
    };

    BorrowingRecord.create.mockResolvedValue(savedRecord);

    const response = await request(app)
      .post("/api/borrowings")
      .set("Authorization", "Bearer student-token")
      .send({ bookId: "book-1" });

    expect(response.status).toBe(201);
    expect(book.status).toBe("Borrowed");
    expect(book.save).toHaveBeenCalled();

    expect(BorrowingRecord.create).toHaveBeenCalledWith({
      book: "book-1",
      student: "student-1",
    });
  });

  test("should return a borrowing record successfully", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    const record = {
      _id: "record-1",
      book: "book-1",
      student: {
        toString: () => "student-1",
      },
      status: "Borrowed",
      save: jest.fn().mockResolvedValue(true),
    };

    BorrowingRecord.findById.mockResolvedValue(record);
    Book.findByIdAndUpdate.mockResolvedValue({});

    const response = await request(app)
      .put("/api/borrowings/record-1/return")
      .set("Authorization", "Bearer student-token");

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Book returned successfully");
    expect(record.status).toBe("Returned");

    expect(Book.findByIdAndUpdate).toHaveBeenCalledWith("book-1", {
      status: "Available",
    });
  });

  test("should prevent a student from returning another student's book", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    const record = {
      student: {
        toString: () => "student-2",
      },
      status: "Borrowed",
      save: jest.fn(),
    };

    BorrowingRecord.findById.mockResolvedValue(record);

    const response = await request(app)
      .put("/api/borrowings/record-1/return")
      .set("Authorization", "Bearer student-token");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Access denied");
    expect(record.save).not.toHaveBeenCalled();
  });

  test("should reject returning an already returned book", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    BorrowingRecord.findById.mockResolvedValue({
      status: "Returned",
    });

    const response = await request(app)
      .put("/api/borrowings/record-1/return")
      .set("Authorization", "Bearer student-token");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Book already returned");
  });

  test("should reject returning a missing borrowing record", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    BorrowingRecord.findById.mockResolvedValue(null);

    const response = await request(app)
      .put("/api/borrowings/record-1/return")
      .set("Authorization", "Bearer student-token");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Borrowing record not found");
  });
});
