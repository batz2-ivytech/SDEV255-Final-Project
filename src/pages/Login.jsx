import { useState } from "react";
import { API_BASE_URL } from "../api";

const DEMO_ACCOUNTS = [
  { label: "Teacher 1 (Prof. Psaro)", username: "teacher1", password: "password123" },
  { label: "Teacher 2 (Prof. Torneko Taloon)", username: "teacher2", password: "password123" },
  { label: "Student 1 (Jessica Albert)", username: "student1", password: "password123" }
];

function Login({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  function fillDemoAccount(account) {
    setMode("login");
    setUsername(account.username);
    setPassword(account.password);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { username, password, name, role }
        : { username, password };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      onLogin(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-container">
      <div className="login-card">
        <h1>Course Portal</h1>
        <p className="login-subtitle">
          {isRegister
            ? "Create a student or teacher account."
            : "Sign in with your username and password."}
        </p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            className={`auth-tab ${!isRegister ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${isRegister ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Create Account
          </button>
        </div>

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Full Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Don Calico"
                required
              />
            </label>
          )}

          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={6}
              required
            />
          </label>

          {isRegister && (
            <label>
              Account Role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </label>
          )}

          <button
            type="submit"
            className="portal-button login-submit"
            disabled={submitting}
          >
            {submitting
              ? "Please wait..."
              : isRegister
                ? "Create Account"
                : "Sign In"}
          </button>
        </form>

        <div className="demo-accounts">
          <p className="demo-heading">Demo Accounts (click to autofill)</p>
          <div className="demo-list">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.username}
                type="button"
                className="demo-account-button"
                onClick={() => fillDemoAccount(account)}
              >
                <strong>{account.label}</strong>
                <span>
                  {account.username} / {account.password}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export default Login;