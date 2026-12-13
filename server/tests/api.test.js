const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const verifyToken = require("../middleware/auth");

const app = express();

jest.mock("jsonwebtoken");

app.get("/protected", verifyToken, (req, res) => {
  res.json({ message: "Access granted" });
});

describe("Authentication API Tests", () => {
  test("should reject requests without a token", async () => {
    const response = await request(app).get("/protected");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Authentication required");
  });

  test("should reject invalid tokens", async () => {
    jwt.verify.mockImplementation(() => {
      throw new Error("Invalid token");
    });

    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid or expired token");
  });

  test("should allow valid tokens", async () => {
    jwt.verify.mockReturnValue({
      id: "test-user",
      role: "Admin",
    });

    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer valid-token");

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Access granted");
  });
});