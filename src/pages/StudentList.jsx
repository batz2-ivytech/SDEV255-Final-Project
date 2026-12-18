// pages/StudentList.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../api";

function StudentList({ title = "Student Search", user, token }) {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/studentList`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return res.json();
      })
      .then(setStudents)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  function openStudent(id) {
    navigate(`/teacher/students/${id}`);
  }

  const filteredStudents = students.filter((student) => {
    const searchText = search.toLowerCase().trim();

    return (
      student.name.toLowerCase().includes(searchText) ||
      student._id.toLowerCase().includes(searchText)
    );
  });

  if (loading) return <p>Loading students...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h2>{title}</h2>

      <input
        className="student-search"
        type="text"
        placeholder="Search by first name, last name, or student ID..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {filteredStudents.length === 0 ? (
        <p>No students found.</p>
      ) : (
        <div className="student-list">
          {filteredStudents.map((student) => (
            <div className="student-card" key={student._id}>
              <h3>{student.name}</h3>

              <p><strong>Student ID:</strong> {student._id}</p>
              <p><strong>Username:</strong> {student.username}</p>
              <p><strong>Class Year:</strong> {student.classYear}</p>
              <p><strong>Major:</strong> {student.major}</p>
              <p><strong>GPA:</strong> {student.gpa}</p>

              <button onClick={() => openStudent(student._id)}>
                Select
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default StudentList;
