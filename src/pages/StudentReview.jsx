
import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../api";

// Randomly shuffle courses
function shuffleCourses(courseList) {
  const shuffled = [...courseList];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function StudentReview({ user, token }) {
  const { id } = useParams();

  const [student, setStudent] = useState(null);
  const [courses, setCourses] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingCourse, setPendingCourse] = useState(null);

  useEffect(() => {
    async function loadStudentData() {
      try {
        const [studentResponse, courseResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/api/studentList`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${API_BASE_URL}/api/courses`)
        ]);

        if (!studentResponse.ok || !courseResponse.ok) {
          throw new Error("Unable to load student or course information.");
        }

        const students = await studentResponse.json();
        const allCourses = await courseResponse.json();

        const selectedStudent = students.find((s) => s._id === id);

        if (!selectedStudent) {
          throw new Error("Student not found.");
        }

        const selectedCourses = selectedStudent.courses || [];
        const selectedCourseIds = selectedCourses.map((course) => course.id);

        // Find General Education courses the student does not have
        const generalEdCourses = allCourses.filter(
          (course) =>
            course.isGeneralEd === true &&
            !selectedCourseIds.includes(course.id) &&
            course.status === "available" &&
            Number(course.seats) > 0
        );

        // Randomly select up to four courses
        const randomPicks = shuffleCourses(generalEdCourses).slice(0, 4);

        setStudent(selectedStudent);
        setCourses(selectedCourses);
        setAvailableCourses(randomPicks);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadStudentData();
  }, [id, token]);

  function addCourse(course) {
  if (Number(course.week) === 1) {
    setPendingCourse(course);
    return;
  }

  saveCourse(course);
}

async function saveCourse(course) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/studentList/${id}/courses`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(course)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to add course.");
    }

    setCourses(data.courses || []);

    setAvailableCourses((previous) =>
      previous.filter(
        (availableCourse) => availableCourse.id !== course.id
      )
    );

    setError("");
    setPendingCourse(null);
  } catch (err) {
    setError(err.message);
  }
}

  async function dropCourse(courseId) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/studentList/${id}/courses/${courseId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to drop course.");
      }

      setCourses(data.courses || []);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <p>Loading student information...</p>;
  }

  if (!student) {
    return <p>{error || "Student not found."}</p>;
  }

  return (
    <main className="home-container">
      <section className="welcome-banner">
        <h1>Student Review</h1>

        <h2>{student.name}</h2>
        <p>Student ID: {student._id}</p>
        <p>Major: {student.major}</p>
        <p>Class Year: {student.classYear}</p>

        <Link className="portal-button" to="/teacher/students">
          Back to Student List
        </Link>

        {error && <p className="login-error">{error}</p>}
        {pendingCourse && (
          <div className="course-modal-overlay">
            <div className="course-modal">
              <h2>Confirm Course Addition</h2>

              <h3>{pendingCourse.name} — {pendingCourse.code}</h3>

              <p>
                This is a first-week course. Adding it will automatically
                assign the status <strong>In Progress</strong>.
              </p>

              <p>
                Teachers cannot drop courses once they are In Progress,
                although the student can still drop the course from their schedule.
              </p>

              <div className="course-modal-actions">
                <button onClick={() => setPendingCourse(null)}>
                  Cancel
                </button>

                <button onClick={() => saveCourse(pendingCourse)}>
                  Yes, Add Course
                </button>
              </div>
            </div>
          </div>
        )}

        <section>
          <h2>Selected Courses</h2>

          {courses.length === 0 ? (
            <p>This student has not selected any courses.</p>
          ) : (
            <ul className="review-course-list">
              {courses.map((course) => (
                <li className="review-course-card" key={course.id}>
                  <div className="review-course-info">
                    <h3>{course.name} — {course.code}</h3>

                    <p>Credit Hours: {course.credits}</p>
                    <p>
                      Week: {Number(course.week) === 2 ? "2nd" : "1st"} Week
                    </p>
                    <p>
                      Class Days: {Array.isArray(course.classDay)
                        ? course.classDay.join(", ")
                        : course.classDay}
                    </p>

                    <span className={course.status === "In Progress" ? "in-progress" : ""}>
                      {course.status}
                    </span>

                    {course.status === "In Progress" ? (
                      <span className="cannot-drop">
                        Can NOT Drop!!
                      </span>
                    ) : (
                      <button onClick={() => dropCourse(course.id)}>
                        Drop
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

                <section>
          <h2>Available Courses</h2>
          

          {availableCourses.length === 0 ? (
            <p>No additional General Education courses available.</p>
          ) : (
            availableCourses.map((course) => (
              <article className="course-card" key={course.id}>
                <h3>{course.name} — {course.code}</h3>

                <p>Credits: {course.credits}</p>

                <p>
                  Week: {Number(course.week) === 1 ? "1st Week" : "2nd Week"}
                </p>

                <p>Status: {course.status}</p>

                <button onClick={() => addCourse(course)}>
                  Add to Student
                </button>
              </article>
            ))
          )}
        </section>
      </section>
    </main>
  );
}

export default StudentReview;
