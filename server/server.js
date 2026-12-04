
import express from "express";
import cors from "cors";
import courseRoutes from "./routes/courses.js";

const app = express();
const PORT = 5000;

// Middleware
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// Test route
app.get("/api", (req, res) => {
  res.json({
    message: "Course Portal backend is running!"
  });
});

// Course CRUD routes
app.use("/api/courses", courseRoutes);

// Start the server
app.listen(PORT, "localhost", () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
