import { useState, useEffect } from "react";
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useNavigate
} from "react-router-dom";

import { API_BASE_URL } from "./api";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Courses from "./pages/Courses";
import CourseReview from "./pages/CourseReview";
import StudentList from "./pages/StudentList";
import StudentReview from "./pages/StudentReview";
import "./App.css";

const STORAGE_KEY = "coursePortalAuth";

function loadSavedAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token && parsed?.user?.role ? parsed : null;
  } catch {
    return null;
  }
}

function Portal() {
  const [auth, setAuth] = useState(loadSavedAuth);
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth?.token) return;

    fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${auth.token}` }
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem(STORAGE_KEY);
          setAuth(null);
        }
      })
      .catch(() => {
        
      });
  }, [auth?.token]);

  function handleLogin(authData) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authData));
    setAuth(authData);
    navigate("/");
  }

  function handleSignOut() {
    localStorage.removeItem(STORAGE_KEY);
    setAuth(null);
    navigate("/login");
  }

  if (!auth) {
    return <Login onLogin={handleLogin} />;
  }

  const { user, token } = auth;
  const role = user.role;

  return (
    <>
      <Navbar role={role} user={user} onSignOut={handleSignOut} />

      <Routes>
        <Route path="/" element={<Home role={role} user={user} />} />

        {role === "student" && (
          <>
            <Route
              path="/student/shopping"
              element={<Courses role={role} user={user} token={token} />}
            />

            <Route
              path="/student/review"
              element={
                <CourseReview
                  title="Course Review"
                  user={user}
                  token={token}
                />
              }
            />
          </>
        )}

        {role === "teacher" && (
          <>
            <Route
              path="/teacher/courses"
              element={<Courses role={role} user={user} token={token} />}
            />

            <Route
              path="/teacher/students"
              element={
                <StudentList
                  title="Student Search"
                  user={user}
                  token={token}
                />
              }
            />

            <Route
              path="/teacher/students/:id"
              element={
                <StudentReview
                  title="Student Review"
                  user={user}
                  token={token}
                />
              }
            />
          </>
        )}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <footer className="footer">
        <p>Course Management System | SDEV255 Final Project</p>
      </footer>
    </>
  );
}

function App() {
  return (
    <HashRouter>
      <Portal />
    </HashRouter>
  );
}

export default App;