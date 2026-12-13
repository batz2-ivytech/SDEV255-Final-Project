import { useState, useEffect } from "react";
import { API_BASE_URL } from "../api";

const API_URL = `${API_BASE_URL}/api/courses`;

function createEmptyForm(instructorName = "") {
  return {
    name: "",
    code: "",
    description: "",
    instructor: instructorName,
    credits: 3,
    week: "1",
    classDay: [],
    seats: 0,
    status: "available"
  };
}

function Courses({ role, user, token }) {
  const defaultInstructor = role === "teacher" ? user?.name || "" : "";

  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(() => createEmptyForm(defaultInstructor));
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isTeacher = role === "teacher";

  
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
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to load courses.");
        }

        return response.json();
      })
      .then((data) => {
        if (active) {
          setCourses(data);
          setError("");
        }
      })
      .catch((err) => {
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

    setForm((previous) => ({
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
      const url = editingId ? `${API_URL}/${editingId}` : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...form,
          credits: Number(form.credits),
          week: Number(form.week),
          seats: Number(form.seats),
          classDay: Array.isArray(form.classDay) ? form.classDay : []
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to save course.");
      }

      setForm(createEmptyForm(defaultInstructor));
      setEditingId(null);
      await loadCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  
  function handleEdit(course) {
    setEditingId(course.id);

    setForm({
      name: course.name,
      code: course.code,
      description: course.description,
      instructor: course.instructor,
      credits: course.credits,
      week: course.week,
      classDay: course.classDay || [],
      seats: course.seats,
      status: course.status
    });
  }

  // Cancel editing
  function handleCancel() {
    setEditingId(null);
    setForm(createEmptyForm(defaultInstructor));
  }

  // DELETE a course
  async function handleDelete(id) {
    if (!window.confirm("Delete this course?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete course.");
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
      <h1>{isTeacher ? "Course Management" : "Course Shopping"}</h1>

      {error && <p role="alert">{error}</p>}

      {isTeacher && (
        <section className="course-form-section">
          <h2>{editingId ? "Edit Course" : "Create Course"}</h2>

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

            <label>
              Week
              <select name="week" value={form.week} onChange={handleChange}>
                <option value="1">1st Week</option>
                <option value="2">2nd Week</option>
              </select>
            </label>
            
            <label>
              Class Days
              <select
                name="classDay"
                multiple
                size={6}
                value={form.classDay}
                onChange={(event) => {
                  const selected = Array.from(
                    event.target.selectedOptions,
                    (option) => option.value
                  );
                  setForm((previous) => ({ ...previous, classDay: selected }));
                }}
              >
                <option value="M">Monday</option>
                <option value="T">Tuesday</option>
                <option value="W">Wednesday</option>
                <option value="TH">Thursday</option>
                <option value="F">Friday</option>
                <option value="V">Virtual</option>
              </select>
            </label>
            
            <label>
              Seats Available
              <input
                type="number"
                name="seats"
                min="0"
                value={form.seats}
                onChange={handleChange}
              />
            </label>
            
            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="available">Available</option>
                <option value="full">Full</option>
              </select>
            </label>

            <button className="portal-button" type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Course"
                  : "Create Course"}
            </button>

            {editingId && (
              <button type="button" onClick={handleCancel} disabled={saving}>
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
          courses.map((course) => {
            const canManage = isTeacher && course.createdBy === user?.id;

            return (
              <article className="course-card" key={course.id}>
                <h3>
                  {course.code} - {course.name}
                </h3>
                <p>{course.description}</p>
                <p>Instructor: {course.instructor}</p>
                <p>Credit Hours: {course.credits}</p>
                <p>Week: {course.week === "2" ? "2nd" : "1st"} Week</p>
                <p>Class Day: {course.classDay}</p>
                <p>
                  Seats: {course.seats} —{" "}
                  <strong>{course.status === "available" ? "Available" : "Full"}</strong>
                </p>

                {canManage && (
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

                {isTeacher && !canManage && (
                  <p className="course-owner-note">
                    Managed by another instructor
                  </p>
                )}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}

export default Courses;
