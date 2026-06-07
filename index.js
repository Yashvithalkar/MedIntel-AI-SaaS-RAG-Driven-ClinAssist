require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const authroutes = require("./routes/auth.routes");
const patientRoutes = require("./routes/patient.routes");
const doctorRoutes = require("./routes/doctor.routes");   

const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(helmet());

console.log("authroutes =", typeof authroutes);
console.log("patientRoutes =", typeof patientRoutes);
console.log("doctorRoutes =", typeof doctorRoutes);
console.log("errorHandler =", typeof errorHandler);

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",

    credential: true,

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

app.use(express.json({ limit: "10mb" }));

app.use(express.urlencoded({ extended: false, limit: "10mb" }));

app.use(cookieParser());

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Medical AI API is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

app.use("/api/auth", authroutes);
app.use("/api/patient", patientRoutes);
app.use("/api/doctor", doctorRoutes);

app.use((req, res, next) => {
  const error = new Error(
    `Route not found: [${req.method}] ${req.originalUrl}`,
  );
  error.statusCode = 404;
  next(error); // send to errorHandler
});

// ==============================================================
// GLOBAL ERROR HANDLER
// ==============================================================
// MUST be the very last app.use() call.
// Express recognizes it by the 4-argument signature (err, req, res, next).
// All next(error) calls from routes and middleware end up here.
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("\n🚀 Medical AI Backend started");
  console.log(`   → Server:      http://localhost:${PORT}`);
  console.log(`   → Health:      http://localhost:${PORT}/health`);
  console.log(`   → Environment: ${process.env.NODE_ENV}`);
  console.log("");
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("⚠️  Unhandled Promise Rejection:", reason);
  // In production: log to error monitoring service (Sentry, Datadog)
  // Don't crash the server for this — just log it
});

// Uncaught Exception (synchronous throw that bubbled to top of call stack)
process.on("uncaughtException", (err) => {
  console.error("💥 Uncaught Exception:", err.message);
  // This IS fatal — the app state could be corrupt. Restart server.
  process.exit(1);
});
