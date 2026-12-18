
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
    status: "available",
    isGeneralEd: false
  };
}

function Courses({ role, user, token }) {
  const defaultInstructor = role === "teacher" ? user?.name || "" : "";

  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [generalEdOnly, setGeneralEdOnly] = useState(false);
  const [form, setForm] = useState(() => createEmptyForm(defaultInstructor));
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isTeacher = role === "teacher";
  const isStudent = role === "student";
  const studentId = user?.id;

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
      seats: course.totalSeats ?? course.seats,
      status: course.status,
      isGeneralEd: course.isGeneralEd === true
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

  // ADD a course to the student's review
  async function handleAdd(course) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/studentList/${studentId}/courses`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(course)
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to add course.");
      }

      setError("");
      await loadCourses();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredCourses = courses.filter((course) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      course.name.toLowerCase().includes(searchText) ||
      course.code.toLowerCase().includes(searchText) ||
      (course.isGeneralEd === true &&
        ["general education", "general ed", "gen ed", "mandatory"].some(
          (term) => term.includes(searchText) || searchText.includes(term)
        ));

    const matchesGeneralEd =
      !generalEdOnly || course.isGeneralEd === true;

    return matchesSearch && matchesGeneralEd;
  });

  const firstWeekCourses = filteredCourses
    .filter((course) => Number(course.week) === 1)
    .sort((a, b) => a.name.localeCompare(b.name));

  const secondWeekCourses = filteredCourses
    .filter((course) => Number(course.week) === 2)
    .sort((a, b) => a.name.localeCompare(b.name));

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
            <label className="class-days-field">
              Class Days
              <div className="class-day-options">
                {[
                  { value: "M", label: "Monday" },
                  { value: "T", label: "Tuesday" },
                  { value: "W", label: "Wednesday" },
                  { value: "TH", label: "Thursday" },
                  { value: "F", label: "Friday" },
                  { value: "V", label: "Virtual" }
                ].map((day) => (
                  <div key={day.value} className="class-day-option">
                    <input
                      type="checkbox"
                      checked={form.classDay.includes(day.value)}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setForm((previous) => ({
                          ...previous,
                          classDay: checked
                            ? [...previous.classDay, day.value]
                            : previous.classDay.filter((d) => d !== day.value)
                        }));
                      }}
                    />
                    {day.label}
                  </div>
                ))}
              </div>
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

            <label className="general-ed-checkbox">
              <input
                type="checkbox"
                name="isGeneralEd"
                checked={form.isGeneralEd}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    isGeneralEd: event.target.checked
                  }))
                }
              />
              General Education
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

      <section className="course-list-section">
        {isStudent && (
          <h4 className="general-ed-note">
            *You only need ONE OF EACH type of mandatory class: ENGL, MATH, SCI & HIST.*
          </h4>
        )}

        {isStudent && (
          <p className="general-ed-note2">
            But you can take as many General Education courses as you want.
          </p>
        )}

        {isStudent && (
          <>
            <input
              type="text"
              className="course-search"
              placeholder="Search by course name, code, or General Education..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <label className="general-ed-filter">
              <input
                type="checkbox"
                checked={generalEdOnly}
                onChange={(event) => setGeneralEdOnly(event.target.checked)}
              />
              Show General Education courses only
            </label>
          </>
        )}

        {loading ? (
          <p>Loading courses...</p>
        ) : filteredCourses.length === 0 ? (
          <p>No courses available.</p>
        ) : (
          <>
            {firstWeekCourses.length > 0 && (
              <div className="course-week-group">
                <h3 className="course-week-heading">1st Week Courses</h3>

                {firstWeekCourses.map((course) => {
                  const canManage = isTeacher && course.createdBy === user?.id;

                  return (
                    <article className="course-card" key={course.id}>
                      <h3>{course.code} - {course.name}</h3>
                      {course.isGeneralEd === true && (
                        <span className="general-ed-label">General Education</span>
                      )}
                      <p>{course.description}</p>
                      <p>Instructor: {course.instructor}</p>
                      <p>Credit Hours: {course.credits}</p>
                      <p>Week: 1st Week</p>
                      <p>Class Day: {course.classDay.join(", ")}</p>
                      <p>
                        Seats: {course.seats} —{" "}
                        <strong>
                          {course.status === "available" ? "Available" : "Full"}
                        </strong>
                      </p>

                      {isStudent && (
                        <button
                          onClick={() => handleAdd(course)}
                          disabled={Number(course.seats) <= 0}
                        >
                          {Number(course.seats) <= 0 ? "Full" : "Add"}
                        </button>
                      )}

                      {canManage && (
                        <div className="course-actions">
                          <button onClick={() => handleEdit(course)} disabled={saving}>
                            Edit
                          </button>
                          <button onClick={() => handleDelete(course.id)} disabled={saving}>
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
                })}
              </div>
            )}

            {secondWeekCourses.length > 0 && (
              <div className="course-week-group">
                <h3 className="course-week-heading">2nd Week Courses</h3>

                {secondWeekCourses.map((course) => {
                  const canManage = isTeacher && course.createdBy === user?.id;

                  return (
                    <article className="course-card" key={course.id}>
                      <h3>{course.code} - {course.name}</h3>
                      {course.isGeneralEd === true && (
                        <span className="general-ed-label">General Education</span>
                      )}
                      <p>{course.description}</p>
                      <p>Instructor: {course.instructor}</p>
                      <p>Credit Hours: {course.credits}</p>
                      <p>Week: 2nd Week</p>
                      <p>Class Day: {course.classDay.join(", ")}</p>
                      <p>
                        Seats: {course.seats} —{" "}
                        <strong>
                          {course.status === "available" ? "Available" : "Full"}
                        </strong>
                      </p>

                      {isStudent && (
                        <button
                          onClick={() => handleAdd(course)}
                          disabled={Number(course.seats) <= 0}
                        >
                          {Number(course.seats) <= 0 ? "Full" : "Add"}
                        </button>
                      )}

                      {canManage && (
                        <div className="course-actions">
                          <button onClick={() => handleEdit(course)} disabled={saving}>
                            Edit
                          </button>
                          <button onClick={() => handleDelete(course.id)} disabled={saving}>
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
                })}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default Courses;
