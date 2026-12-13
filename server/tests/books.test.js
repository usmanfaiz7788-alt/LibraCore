
const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("jsonwebtoken");

jest.mock("../models/book", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
}));

jest.mock("../models/borrowingrecord", () => ({
  findOne: jest.fn(),
}));

const Book = require("../models/book");
const BorrowingRecord = require("../models/borrowingrecord");
const booksRouter = require("../routes/books");

const app = express();

app.use(express.json());
app.set("io", { emit: jest.fn() });
app.use("/api/books", booksRouter);

describe("Books API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should reject users without a token", async () => {
    const response = await request(app).get("/api/books");

    expect(response.status).toBe(401);
  });

  test("should prevent students from adding books", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    const response = await request(app)
      .post("/api/books")
      .set("Authorization", "Bearer student-token")
      .send({
        title: "Test Book",
        author: "Test Author",
        category: "Education",
        isbn: "TEST-001",
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Admin access required");
  });

  test("should allow admins to add books", async () => {
    jwt.verify.mockReturnValue({
      id: "admin-1",
      role: "Admin",
    });

    Book.create.mockResolvedValue({
      _id: "book-1",
      title: "Test Book",
      author: "Test Author",
      category: "Education",
      isbn: "TEST-002",
    });

    const response = await request(app)
      .post("/api/books")
      .set("Authorization", "Bearer admin-token")
      .send({
        title: "Test Book",
        author: "Test Author",
        category: "Education",
        isbn: "TEST-002",
      });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe("Test Book");
  });

  test("should allow admins to update books", async () => {
    jwt.verify.mockReturnValue({
      id: "admin-1",
      role: "Admin",
    });

    Book.findByIdAndUpdate.mockResolvedValue({
      _id: "book-1",
      title: "Updated Book",
      author: "Test Author",
      category: "Education",
      isbn: "TEST-003",
    });

    const response = await request(app)
      .put("/api/books/book-1")
      .set("Authorization", "Bearer admin-token")
      .send({
        title: "Updated Book",
      });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe("Updated Book");
  });

  test("should prevent students from updating books", async () => {
    jwt.verify.mockReturnValue({
      id: "student-1",
      role: "Student",
    });

    const response = await request(app)
      .put("/api/books/book-1")
      .set("Authorization", "Bearer student-token")
      .send({
        title: "Updated Book",
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Admin access required");
  });

  test("should prevent deleting a borrowed book", async () => {
    jwt.verify.mockReturnValue({
      id: "admin-1",
      role: "Admin",
    });

    Book.findById.mockResolvedValue({
      _id: "book-1",
    });

    BorrowingRecord.findOne.mockResolvedValue({
      status: "Borrowed",
    });

    const response = await request(app)
      .delete("/api/books/book-1")
      .set("Authorization", "Bearer admin-token");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Cannot delete a book that is currently borrowed"
    );

    expect(Book.findByIdAndDelete).not.toHaveBeenCalled();
  });

  test("should allow deleting an available book", async () => {
    jwt.verify.mockReturnValue({
      id: "admin-1",
      role: "Admin",
    });

    Book.findById.mockResolvedValue({
      _id: "book-2",
    });

    BorrowingRecord.findOne.mockResolvedValue(null);

    Book.findByIdAndDelete.mockResolvedValue({
      _id: "book-2",
    });

    const response = await request(app)
      .delete("/api/books/book-2")
      .set("Authorization", "Bearer admin-token");

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Book deleted successfully");
    expect(Book.findByIdAndDelete).toHaveBeenCalledWith("book-2");
  });
});
