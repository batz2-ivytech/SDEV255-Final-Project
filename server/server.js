import process from "node:process";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import courseRoutes from "./routes/courses.js";
import studentRoutes from "./routes/studentList.js";



const app = express();
const PORT = process.env.PORT || 5000;

// Allowed frontend addresses
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:4173",
  "https://batz2-ivytech.github.io"
];

// Middleware
app.use(
  cors({
    origin: allowedOrigins,
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(express.json());

// Homepage test route
app.get("/", (req, res) => {
  res.json({
    message: "Course Portal backend is running!",
    authEndpoint: "/api/auth",
    coursesEndpoint: "/api/courses"
  });
});

// API test route
app.get("/api", (req, res) => {
  res.json({
    message: "Course Portal backend is running!"
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/studentList", studentRoutes);

// Start the server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
});