
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../api";

function CourseReview({ user, token }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const studentId = user?.id;
  const isTeacher = user?.role === "teacher";

  async function loadCourses() {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/studentList/${studentId}/courses`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load courses.");
      }

      setCourses(data.courses || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (studentId) {
      loadCourses();
    } else {
      setError("Unable to identify student.");
      setLoading(false);
    }
  }, [studentId]);

  async function dropCourse(courseId) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/studentList/${studentId}/courses/${courseId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not drop course.");
      }

      setCourses(data.courses || []);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  function canDrop(course) {
    return !(isTeacher && course.status === "In Progress");
  }

  return (
    <main className="home-container">
      <section className="welcome-banner">
        <h1>Course Review</h1>

        <Link className="portal-button" to="/">
          Return Home
        </Link>

        {error && <p className="login-error">{error}</p>}

        {loading ? (
          <p>Loading your courses...</p>
        ) : courses.length === 0 ? (
          <p>You haven't added any courses yet.</p>
        ) : (
          <ul className="review-course-list">
            {courses.map((course) => (
              <li key={course.id} className="review-course-card">
                <div className="review-course-info">
                  <h3>{course.code} - {course.name}</h3>

                  <p>Credit Hours: {course.credits}</p>

                  <p>
                    Week: {Number(course.week) === 2 ? "2nd" : "1st"} Week
                  </p>

                  <p>
                    Class Days: {Array.isArray(course.classDay)
                      ? course.classDay.join(", ")
                      : course.classDay}
                  </p>

                  <span
                    className={
                      course.status === "In Progress" ? "in-progress" : ""
                    }
                  >
                    {course.status}
                  </span>
                </div>

                {canDrop(course) && (
                  <button onClick={() => dropCourse(course.id)}>
                    Drop
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default CourseReview;
