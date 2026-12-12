import express from "express";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { JWT_SECRET, requireAuth } from "../middleware/auth.js";

const router = express.Router();
const usersFile = new URL("../data/users.json", import.meta.url);

function saveUsers(users) {
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function readUsers() {
  if (!fs.existsSync(usersFile)) {
    fs.writeFileSync(usersFile, "[]");
  }

  const users = JSON.parse(fs.readFileSync(usersFile, "utf8"));

  if (users.length === 0) {
    const defaultHash = bcrypt.hashSync("password123", 10);
    const seededUsers = [
      {
        id: "teacher-1",
        username: "teacher1",
        name: "Prof. Psaro",
        role: "teacher",
        passwordHash: defaultHash
      },
      {
        id: "teacher-2",
        username: "teacher2",
        name: "Prof. Torneko Taloon",
        role: "teacher",
        passwordHash: defaultHash
      },
      {
        id: "student-1",
        username: "student1",
        name: "Jessica Albert",
        role: "student",
        passwordHash: defaultHash
      }
    ];
    saveUsers(seededUsers);
    return seededUsers;
  }

  return users;
}

function createAuthResponse(user) {
  const safeUser = {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role
  };

  const token = jwt.sign(safeUser, JWT_SECRET, { expiresIn: "7d" });
  return { token, user: safeUser };
}

readUsers();

router.post("/register", async (req, res) => {
  const { username, password, name, role } = req.body || {};

  const cleanUsername = typeof username === "string" ? username.trim() : "";
  const cleanName =
    typeof name === "string" && name.trim() ? name.trim() : cleanUsername;

  if (cleanUsername.length < 3) {
    return res
      .status(400)
      .json({ message: "Username must be at least 3 characters." });
  }

  if (typeof password !== "string" || password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters." });
  }

  if (role !== "student" && role !== "teacher") {
    return res
      .status(400)
      .json({ message: "Role must be either student or teacher." });
  }

  const users = readUsers();
  const duplicate = users.find(
    (u) => u.username.toLowerCase() === cleanUsername.toLowerCase()
  );

  if (duplicate) {
    return res.status(409).json({ message: "Username is already taken." });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const newUser = {
    id: randomUUID(),
    username: cleanUsername,
    name: cleanName,
    role,
    passwordHash
  };

  users.push(newUser);
  saveUsers(users);

  res.status(201).json(createAuthResponse(newUser));
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== "string" || typeof password !== "string") {
    return res
      .status(400)
      .json({ message: "Username and password are required." });
  }

  const users = readUsers();
  const user = users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase()
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid username or password." });
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    return res.status(401).json({ message: "Invalid username or password." });
  }

  res.json(createAuthResponse(user));
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;