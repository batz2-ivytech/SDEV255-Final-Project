
import { useState, useEffect } from "react";

const API_URL = import.meta.env.DEV
  ? "http://localhost:5000/api/courses"
  : "https://sdev255-course-portal-api.onrender.com/api/courses";

const emptyForm = {
  name: "",
  code: "",
  description: "",
  instructor: "",
  credits: 3
};

function Courses({ role }) {
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isTeacher = role === "teacher";

  // READ: Refresh courses after changes
  async function loadCourses() {
    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to load courses.");
      }

      const data = await response.json();
      setCourses(data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load courses when the page opens
  useEffect(() => {
    let active = true;

    fetch(API_URL)
      .then(response => {
        if (!response.ok) {
          throw new Error("Unable to load courses.");
        }

        return response.json();
      })
      .then(data => {
        if (active) {
          setCourses(data);
          setError("");
        }
      })
      .catch(err => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Handle form input changes
  function handleChange(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  // CREATE or UPDATE a course
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...form,
          credits: Number(form.credits)
        })
      });

      if (!response.ok) {
        throw new Error("Unable to save course.");
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Populate the form for editing
  function handleEdit(course) {
    setEditingId(course.id);

    setForm({
      name: course.name,
      code: course.code,
      description: course.description,
      instructor: course.instructor,
      credits: course.credits
    });
  }

  // Cancel editing
  function handleCancel() {
    setEditingId(null);
    setForm(emptyForm);
  }

  // DELETE a course
  async function handleDelete(id) {
    if (!window.confirm("Delete this course?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Unable to delete course.");
      }

      if (editingId === id) {
        handleCancel();
      }

      await loadCourses();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="courses-container">
      <h1>
        {isTeacher ? "Course Management" : "Course Shopping"}
      </h1>

      {error && <p role="alert">{error}</p>}

      {isTeacher && (
        <section className="course-form-section">
          <h2>
            {editingId ? "Edit Course" : "Create Course"}
          </h2>

          <form className="course-form" onSubmit={handleSubmit}>
            <label>
              Course Name
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Course Code
              <input
                name="code"
                value={form.code}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
              />
            </label>

            <label>
              Instructor
              <input
                name="instructor"
                value={form.instructor}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Credit Hours
              <input
                type="number"
                name="credits"
                min="1"
                step="1"
                value={form.credits}
                onChange={handleChange}
                required
              />
            </label>

            <button
              className="portal-button"
              type="submit"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Course"
                  : "Create Course"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            )}
          </form>
        </section>
      )}

      <section className="course-list">
        <h2>Available Courses</h2>

        {loading ? (
          <p>Loading courses...</p>
        ) : courses.length === 0 ? (
          <p>No courses available.</p>
        ) : (
          courses.map(course => (
            <article className="course-card" key={course.id}>
              <h3>{course.code} - {course.name}</h3>
              <p>{course.description}</p>
              <p>Instructor: {course.instructor}</p>
              <p>Credit Hours: {course.credits}</p>

              {isTeacher && (
                <div className="course-actions">
                  <button
                    onClick={() => handleEdit(course)}
                    disabled={saving}
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(course.id)}
                    disabled={saving}
                  >
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </main>
  );
}

export default Courses;
