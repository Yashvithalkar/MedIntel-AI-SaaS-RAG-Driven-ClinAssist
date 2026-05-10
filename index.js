// ==============================================================
// index.js — Express Application Entry Point
// ==============================================================
//
// THIS FILE DOES 3 THINGS:
//   1. Loads environment variables from .env
//   2. Configures Express with all global middleware
//   3. Mounts all route groups and starts the HTTP server
//
// MIDDLEWARE ORDER MATTERS:
//   Express processes middleware top-to-bottom.
//   Wrong order = broken behavior. The order below is correct.
//
//   helmet()        → set security headers (must be first)
//   cors()          → allow cross-origin requests from React
//   morgan()        → log every request to terminal
//   express.json()  → parse JSON request bodies
//   cookieParser()  → parse cookies (needed to read JWT cookie)
//   routes          → your actual API routes
//   errorHandler    → catch all errors (MUST be last)
// ==============================================================

// Step 1: Load .env BEFORE anything else
// All process.env.XYZ values are undefined until this runs
require('dotenv').config();

const express      = require('express');
const helmet       = require('helmet');
const cors         = require('cors');
const morgan       = require('morgan');
const cookieParser = require('cookie-parser');

// Import route files
const authRoutes    = require('./routes/auth.routes');
const patientRoutes = require('./routes/patient.routes');
const doctorRoutes  = require('./routes/doctor.routes');

// Import global error handler (runs AFTER all routes)
const errorHandler = require('./middleware/errorHandler');

// --- Create the Express application instance ---
const app = express();

// ==============================================================
// GLOBAL MIDDLEWARE STACK
// ==============================================================

// --- 1. Helmet: HTTP Security Headers ---
// Sets ~14 HTTP headers automatically to prevent common attacks:
//   X-Frame-Options: DENY               → prevents clickjacking
//   X-Content-Type-Options: nosniff     → prevents MIME sniffing
//   X-XSS-Protection: 1; mode=block    → XSS filter
//   Strict-Transport-Security          → forces HTTPS
//   Content-Security-Policy            → controls resource loading
// One line of code = major security improvement. Always use it.
app.use(helmet());

// --- 2. CORS: Cross-Origin Resource Sharing ---
// By default, browsers BLOCK requests from a different origin.
// Our React app runs on http://localhost:5173
// Our API runs on http://localhost:5000
// Different ports = different origins = browser blocks the request.
// CORS tells the browser "this origin is allowed to call our API".
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',

  // credentials: true is CRITICAL for cookie-based auth.
  // Without this, the browser will NOT send cookies with API requests.
  // Without this, cookies will NOT be set by the server.
  // This is the #1 reason cookies "don't work" in React + Node projects.
  credentials: true,

  // Which HTTP methods are allowed from the frontend
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

  // Which headers the frontend is allowed to send
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// --- 3. Morgan: HTTP Request Logger ---
// Logs every request to the terminal in development:
//   POST /api/auth/login 200 45ms - 123b
// 'dev' format = colourized, concise output
// In production, use 'combined' format (Apache log format) for log aggregators
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// --- 4. express.json(): Parse JSON Request Bodies ---
// Converts incoming JSON body to req.body JavaScript object.
// Without this: req.body = undefined (you'd get nothing from POST requests)
// limit: '10mb' prevents huge payloads from crashing the server (DoS protection)
app.use(express.json({ limit: '10mb' }));

// --- 5. express.urlencoded(): Parse Form Data ---
// For HTML form submissions (Content-Type: application/x-www-form-urlencoded)
// extended: false = use Node's built-in querystring library (simpler, sufficient)
// extended: true  = use qs library (supports nested objects)
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

// --- 6. cookie-parser: Parse HTTP Cookies ---
// Converts the raw Cookie header string into req.cookies object.
// Without this: req.cookies = undefined → auth middleware can't read JWT.
// The process.env.COOKIE_SECRET would sign cookies for tamper detection,
// but since JWT itself is already signed, we don't need cookie signing here.
app.use(cookieParser());

// ==============================================================
// HEALTH CHECK ROUTE
// ==============================================================
// Simple endpoint to verify the server is running.
// Used by:
//   - You: curl http://localhost:5000/health
//   - AWS Load Balancer: health check endpoint
//   - Monitoring tools (UptimeRobot, etc.)
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Medical AI API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ==============================================================
// API ROUTES
// ==============================================================
// Mount each router at its base path.
// All routes inside auth.routes.js will be prefixed with /api/auth
//   e.g. router.post('/login') → accessible at POST /api/auth/login
//   e.g. router.post('/register') → accessible at POST /api/auth/register

app.use('/api/auth',    authRoutes);     // /api/auth/login, /register, /logout, /me
app.use('/api/patient', patientRoutes);  // /api/patient/profile, /diagnoses
app.use('/api/doctor',  doctorRoutes);   // /api/doctor/patients, /diagnoses/pending

// ==============================================================
// 404 HANDLER
// ==============================================================
// If no route matched above, this catches it.
// Must come AFTER all routes but BEFORE errorHandler.
app.use((req, res, next) => {
  const error = new Error(`Route not found: [${req.method}] ${req.originalUrl}`);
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

// ==============================================================
// START THE SERVER
// ==============================================================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('\n🚀 Medical AI Backend started');
  console.log(`   → Server:      http://localhost:${PORT}`);
  console.log(`   → Health:      http://localhost:${PORT}/health`);
  console.log(`   → Environment: ${process.env.NODE_ENV}`);
  console.log('');
});

// ==============================================================
// UNHANDLED REJECTION / EXCEPTION SAFETY NETS
// ==============================================================
// These catch any errors that weren't caught by try/catch or next(err).
// Without these, Node.js would crash silently in some edge cases.

// Unhandled Promise Rejection (e.g. async function threw but wasn't caught)
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️  Unhandled Promise Rejection:', reason);
  // In production: log to error monitoring service (Sentry, Datadog)
  // Don't crash the server for this — just log it
});

// Uncaught Exception (synchronous throw that bubbled to top of call stack)
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err.message);
  // This IS fatal — the app state could be corrupt. Restart server.
  process.exit(1);
});