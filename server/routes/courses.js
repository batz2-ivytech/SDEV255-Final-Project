import express from "express";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();
const dataFile = new URL("../data/courses.json", import.meta.url);

// Read courses from the JSON file
function readCourses() {
  return JSON.parse(fs.readFileSync(dataFile, "utf8"));
}

// Save courses to the JSON file
function saveCourses(courses) {
  fs.writeFileSync(dataFile, JSON.stringify(courses, null, 2));
}

// Validate course information
function validateCourse(body) {
  const { name, code, description, instructor, credits, week, classDay, seats, status } = body;

  if (
    typeof name !== "string" || !name.trim() ||
    typeof code !== "string" || !code.trim() ||
    typeof description !== "string" ||
    typeof instructor !== "string" || !instructor.trim() ||
    !Number.isInteger(Number(credits)) ||
    Number(credits) < 1
  ) {
    return null;
  }

  return {
    name: name.trim(),
    code: code.trim(),
    description: description.trim(),
    instructor: instructor.trim(),
    credits: Number(credits), 
    week: Number(week),
    classDay: Array.isArray(classDay) ? classDay: [],
    seats: Number. isInteger(Number(seats)) ? Number(seats) : 0,
    status: typeof status === "string" ? status.trim() : "available"
  };
}

// READ: Get all courses
router.get("/", (req, res) => {
  res.json(readCourses());
});

// READ: Get a specific course
router.get("/:id", (req, res) => {
  const courses = readCourses();
  const course = courses.find((c) => c.id === req.params.id);

  if (!course) {
    return res.status(404).json({ message: "Course not found" });
  }

  res.json(course);
});

// CREATE: Add a new course (Teachers only)
router.post("/", requireAuth, requireRole("teacher"), (req, res) => {
  const courseData = validateCourse(req.body || {});

  if (!courseData) {
    return res.status(400).json({ message: "Invalid course information" });
  }

  const courses = readCourses();

  const newCourse = {
    id: randomUUID(),
    ...courseData,
    createdBy: req.user.id
  };

  courses.push(newCourse);
  saveCourses(courses);

  res.status(201).json(newCourse);
});

// UPDATE: Edit an existing course (Creator teacher only)
router.put("/:id", requireAuth, requireRole("teacher"), (req, res) => {
  const courses = readCourses();
  const index = courses.findIndex((c) => c.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: "Course not found" });
  }

  if (courses[index].createdBy !== req.user.id) {
    return res
      .status(403)
      .json({ message: "You can only edit courses you created." });
  }

  const courseData = validateCourse(req.body || {});

  if (!courseData) {
    return res.status(400).json({ message: "Invalid course information" });
  }

  courses[index] = {
    ...courseData,
    id: courses[index].id,
    createdBy: courses[index].createdBy
  };

  saveCourses(courses);
  res.json(courses[index]);
});

// DELETE: Remove a course (Creator teacher only)
router.delete("/:id", requireAuth, requireRole("teacher"), (req, res) => {
  const courses = readCourses();
  const index = courses.findIndex((c) => c.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: "Course not found" });
  }

  if (courses[index].createdBy !== req.user.id) {
    return res
      .status(403)
      .json({ message: "You can only delete courses you created." });
  }

  courses.splice(index, 1);
  saveCourses(courses);

  res.json({ message: "Course deleted successfully" });
});

export default router;
