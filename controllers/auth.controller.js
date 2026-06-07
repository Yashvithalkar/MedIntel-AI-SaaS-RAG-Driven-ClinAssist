// ==============================================================
// controllers/auth.controller.js — Auth HTTP Request Handlers
// ==============================================================
//
// PURPOSE:
//   Controllers handle the HTTP layer only:
//     - Read data from req (req.body, req.cookies, req.user)
//     - Call the service (business logic)
//     - Send the response (res.json, res.cookie, res.status)
//     - Forward errors to errorHandler via next(err)
//
//   Controllers do NOT: write SQL, hash passwords, or sign tokens.
//   That's the service's job.
//
// COOKIE SETTINGS EXPLAINED:
//   httpOnly: true  → JS cannot access this cookie (document.cookie won't show it)
//                     Protects against XSS attacks that steal tokens
//   secure: true    → cookie only sent over HTTPS (not plain HTTP)
//                     Set false in dev (localhost is HTTP)
//   sameSite: 'strict' → cookie only sent for same-site requests
//                        Protects against CSRF attacks
//   maxAge          → expiry in milliseconds (matches JWT expiry)
// ==============================================================

const authService = require("../services/auth.service");

// ==============================================================
// POST /api/auth/register
// Body: { name, email, password, role? }
// ==============================================================
const register = async (req, res, next) => {
  try {
    // Validation already ran (registerRules + validate middleware)
    // If we're here, req.body is valid
    console.log("yash1");
    const { name, email, password, role } = req.body;

    // Call service — throws if email exists or DB fails
    const user = await authService.register({ name, email, password, role });

    // 201 Created (not 200 OK) — a new resource was created
    res.status(201).json({
      success: true,
      message: "Account created successfully. Please log in.",
      data: { user },
    });
    
  } catch (err) {
    // Pass error to global errorHandler middleware
    // errorHandler will read err.statusCode and err.message
    next(err);
  }
};

// ==============================================================
// POST /api/auth/login
// Body: { email, password }
// ==============================================================
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Service returns { token, user } or throws
    const { token, user } = await authService.login({ email, password });

    // --- Set JWT as httpOnly cookie ---
    // This is the key security decision: cookie > localStorage
    //
    // 7 days in milliseconds: 7 * 24 * 60 * 60 * 1000 = 604800000
    // maxAge must match JWT expiresIn or one will expire before the other
    res.cookie("token", token, {
      httpOnly: true, // JS can't read this cookie → XSS safe

      // secure: true ONLY in production (HTTPS)
      // In development (HTTP), secure:true would block the cookie entirely
      secure: process.env.NODE_ENV === "production",

      // sameSite: 'strict' → cookie not sent on cross-site requests
      // Use 'lax' if you need OAuth redirects from external sites
      sameSite: "strict",

      // maxAge in milliseconds — 7 days
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: { user },
      // NOTE: we do NOT send the token in the response body
      // It's in the httpOnly cookie — client never sees the raw token
    });
  } catch (err) {
    next(err);
  }
};

// ==============================================================
// POST /api/auth/logout
// No body needed — just clear the cookie
// ==============================================================
const logout = (req, res) => {
  // Overwrite the 'token' cookie with an empty value
  // maxAge: 0 means the cookie expires immediately (browser deletes it)
  // Must use same cookie name + same options as when it was set
  res.cookie("token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 0, // expire NOW
  });

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

// ==============================================================
// GET /api/auth/me
// Protected route — auth middleware runs first, populates req.user
// ==============================================================
const getMe = async (req, res, next) => {
  try {
    // req.user.id was set by auth.js middleware after JWT verification
    const user = await authService.getMe(req.user.id);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout, getMe };
