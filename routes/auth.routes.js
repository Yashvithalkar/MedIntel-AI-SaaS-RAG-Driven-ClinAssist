// ==============================================================
// routes/auth.routes.js — Auth API Routes
// ==============================================================
//
// ROUTES DEFINED HERE:
//   POST /api/auth/register  → create new account
//   POST /api/auth/login     → login + set JWT cookie
//   POST /api/auth/logout    → clear the JWT cookie
//   GET  /api/auth/me        → get current logged-in user (protected)
//
// MIDDLEWARE CHAIN (order matters):
//   For /register:
//     registerRules → validate → authController.register
//     1. registerRules: run validation checks on req.body
//     2. validate:      if any checks failed, return 422 with errors
//     3. controller:    only reached if all validations passed
//
//   For /me (protected route):
//     auth → authController.getMe
//     1. auth: verify JWT cookie, populate req.user
//     2. getMe: fetch fresh user data, send response
//
// HOW app.use() PREFIX WORKS:
//   In index.js:  app.use('/api/auth', authRoutes)
//   In this file: router.post('/login', ...)
//   Result:       POST /api/auth/login
//   The prefix is automatically prepended.
// ==============================================================

const express    = require('express');
const router     = express.Router();

// Middleware
const auth     = require('../middleware/auth');
const validate = require('../middleware/validate');

// Validation rules
const { registerRules, loginRules } = require('../validators/auth.validator');

// Controller (HTTP handlers)
const authController = require('../controllers/auth.controller');

// ==============================================================
// PUBLIC ROUTES (no auth required)
// ==============================================================

// POST /api/auth/register
// Chain: validation rules → validate → controller
console.log("loginRules =", typeof loginRules);
console.log("validate =", typeof validate);
console.log("authController.login =", typeof authController.login);
console.log("authController.register =", typeof authController.register);
console.log("authController.logout =", typeof authController.logout);


router.post(
  '/register',
  registerRules,          // [middleware array] run all validation rules
  validate,               // check if rules passed, return 422 if not
  authController.register // actual handler (only runs if validation passed)
);

// POST /api/auth/login
router.post(
  '/login',
  loginRules,
  validate,
  authController.login
);

// POST /api/auth/logout
// No validation needed — just clearing a cookie
router.post('/logout', authController.logout);

// ==============================================================
// PROTECTED ROUTES (auth middleware required)
// ==============================================================

// GET /api/auth/me
// auth middleware verifies JWT first, then controller reads req.user
router.get('/me', auth, authController.getMe);

module.exports = router;