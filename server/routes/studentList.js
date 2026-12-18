
import express from "express";
import fs from "node:fs";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
const studentCoursesFile = new URL(
  "../data/studentCourses.json",
  import.meta.url
);

const coursesFile = new URL(
  "../data/courses.json",
  import.meta.url
);

const students = [
  {_id: "768490", name: "Jessica Albert", username: "student1", classYear: "Junior", major: "SDEV Software Development", gpa: 3.8 },
  {_id: "768491", name: "Michael Brown", username: "mikbrown491", classYear: "Sophomore", major: "SDEV Web Development", gpa: 3.6 },
  {_id: "768492", name: "Sarah Davis", username: "sardavis492", classYear: "Senior", major: "DBSM Database Management", gpa: 3.9 },
  {_id: "778493", name: "David Wilson", username: "davwilson493", classYear: "Freshman", major: "AGRI Agriculture", gpa: 2.7 },
  {_id: "778494", name: "Lisa Miller", username: "lismiller494", classYear: "Junior", major: "SDEV Cybersecurity", gpa: 3.8 },
  {_id: "778495", name: "James Taylor", username: "jamtaylor495", classYear: "Senior", major: "SDEV Game Development", gpa: 2.9 },
  {_id: "738496", name: "Emily Johnson", username: "emijohnson496", classYear: "Sophomore", major: "SDEV Artificial Intelligence", gpa: 3.8 },
  {_id: "738497", name: "Robert Garcia", username: "robgarcia497", classYear: "Junior", major: "SA Studio Art", gpa: 4.0 },
  {_id: "728498", name: "Jennifer Martinez", username: "jenmartinez498", classYear: "Senior", major: "BUSN Business Administration", gpa: 3.9 },
  {_id: "748499", name: "William Rodriguez", username: "wilrodriguez499", classYear: "Freshman", major: "MC Medical Computing", gpa: 2.6 },
];

// Read saved student courses
function readStudentCourses() {
  if (!fs.existsSync(studentCoursesFile)) {
    fs.writeFileSync(studentCoursesFile, "{}");
  }

  const savedCourses = JSON.parse(
    fs.readFileSync(studentCoursesFile, "utf8")
  );

  let updated = false;

  Object.values(savedCourses).forEach((studentCourses) => {
    studentCourses.forEach((course) => {
      const correctStatus =
        Number(course.week) === 1 ? "In Progress" : "Enrolled";

      if (course.status !== correctStatus) {
        course.status = correctStatus;
        updated = true;
      }
    });
  });

  if (updated) {
    saveStudentCourses(savedCourses);
  }

  return savedCourses;
}

// Save student courses
function saveStudentCourses(courses) {
  fs.writeFileSync(
    studentCoursesFile,
    JSON.stringify(courses, null, 2)
  );
}

// Read saved course catalog
function readCourses() {
  return JSON.parse(fs.readFileSync(coursesFile, "utf8"));
}

// Save updated course catalog
function saveCourses(courses) {
  fs.writeFileSync(coursesFile, JSON.stringify(courses, null, 2));
}

// Get all students with their saved courses
router.get("/", (req, res) => {
  const savedCourses = readStudentCourses();

  const withCourses = students.map((student) => ({
    ...student,
    courses: savedCourses[student._id] || [],
  }));

  res.json(withCourses);
});

// Get a specific student's courses
router.get("/:id/courses", (req, res) => {
  const student = students.find((s) => s._id === req.params.id);

  if (!student) {
    return res.status(404).json({ message: "Student not found." });
  }

  const savedCourses = readStudentCourses();

  res.json({
    courses: savedCourses[student._id] || [],
  });
});

// Add a course to a student's review
router.post("/:id/courses", (req, res) => {
  const student = students.find((s) => s._id === req.params.id);

  if (!student) {
    return res.status(404).json({ message: "Student not found." });
  }

  const savedCourses = readStudentCourses();

  savedCourses[student._id] = savedCourses[student._id] || [];

  const alreadyAdded = savedCourses[student._id].some(
    (course) => course.id === req.body.id
  );

  if (alreadyAdded) {
    return res.status(409).json({
      message: "This course has already been added."
    });
  }

  // Get the actual course from the shared course catalog
  const catalogCourses = readCourses();

  const course = catalogCourses.find(
    (c) => c.id === req.body.id
  );

  if (!course) {
    return res.status(404).json({
      message: "Course not found."
    });
  }

  if (Number(course.seats) <= 0) {
    return res.status(400).json({
      message: "This course is full. No seats are available."
    });
  }

  // Decrease the shared available seat count
  course.seats = Number(course.seats) - 1;
  course.status = course.seats > 0 ? "available" : "full";

  // Set the student's enrollment status based on the course week
  const newCourse = {
    ...course,
    status: Number(course.week) === 1 ? "In Progress" : "Enrolled"
  };

  savedCourses[student._id].push(newCourse);

  saveCourses(catalogCourses);
  saveStudentCourses(savedCourses);

  res.json({
    ...student,
    courses: savedCourses[student._id]
  });
});

// Drop a course from a student's review
router.delete("/:id/courses/:courseId", requireAuth, (req, res) => {
  const student = students.find((s) => s._id === req.params.id);

  if (!student) {
    return res.status(404).json({ message: "Student not found." });
  }

  const savedCourses = readStudentCourses();
  const courses = savedCourses[student._id] || [];

  const course = courses.find(
    (c) => c.id === req.params.courseId
  );

  if (!course) {
    return res.status(404).json({
      message: "Student is not enrolled in this course."
    });
  }

  if (req.user?.role === "teacher" && course.status === "In Progress") {
    return res.status(400).json({
      message: "Cannot drop a course that is In Progress."
    });
  }

  // Restore the seat in the shared course catalog
  const catalogCourses = readCourses();

  const catalogCourse = catalogCourses.find(
    (c) => c.id === req.params.courseId
  );

  if (catalogCourse) {
  catalogCourse.seats = Number(catalogCourse.seats) + 1;

  if (catalogCourse.totalSeats !== undefined) {
    catalogCourse.seats = Math.min(
      Number(catalogCourse.totalSeats),
      catalogCourse.seats
    );
  }

  catalogCourse.status =
    catalogCourse.seats > 0 ? "available" : "full";

  saveCourses(catalogCourses);
}

  // Remove the course from the student's list
  savedCourses[student._id] = courses.filter(
    (c) => c.id !== req.params.courseId
  );

  saveStudentCourses(savedCourses);

  res.json({
    ...student,
    courses: savedCourses[student._id]
  });
});

export default router;
