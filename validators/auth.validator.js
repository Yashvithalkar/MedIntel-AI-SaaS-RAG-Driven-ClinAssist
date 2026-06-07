// ==============================================================
// validators/auth.validator.js — Validation Rules for Auth Routes
// ==============================================================
//
// PURPOSE:
//   Define the validation rules for register and login forms.
//   These run as middleware BEFORE the controller.
//   If validation fails, the request never reaches the controller.
//
// HOW express-validator WORKS:
//   Each rule is a middleware. They run in sequence, collecting errors.
//   After all rules run, validate.js checks if any errors were collected.
//
//   body('email')               → target the 'email' field in req.body
//   .trim()                     → strip whitespace before/after
//   .notEmpty()                 → field must not be empty string
//   .withMessage('...')         → custom error message for THIS rule
//   .isEmail()                  → must be valid email format
//   .normalizeEmail()           → lowercase + remove dots from Gmail etc.
//
// USAGE IN ROUTES:
//   const { registerRules, loginRules } = require('../validators/auth.validator');
//   const validate = require('../middleware/validate');
//
//   router.post('/register', registerRules, validate, controller.register);
//   router.post('/login',    loginRules,    validate, controller.login);
// ==============================================================

const { body } = require('express-validator');

// ==============================================================
// registerRules — Validation for POST /api/auth/register
// ==============================================================
const registerRules = [

  // --- name ---
  body('name')
    .trim()                                     // remove leading/trailing spaces
    .notEmpty().withMessage('Name is required') // can't be empty
    .isLength({ min: 2, max: 100 })             // length range
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)                   // only letters and spaces
    .withMessage('Name can only contain letters and spaces'),

  // --- email ---
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    // normalizeEmail: 'Test@Gmail.com' → 'test@gmail.com'
    // Prevents duplicate accounts with same email, different casing
    .normalizeEmail(),

  // --- password ---
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    // Regex breakdown:
    //   (?=.*[a-z])  → at least one lowercase letter
    //   (?=.*[A-Z])  → at least one uppercase letter
    //   (?=.*\d)     → at least one digit
    // This enforces minimum password strength
    .matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and a number'),

  // --- role (optional — defaults to 'patient' in model) ---
  body('role')
    .optional()                                        // field is not required
    .isIn(['patient', 'doctor'])                       // only these values allowed
    .withMessage("Role must be 'patient' or 'doctor'"),
    // Note: 'admin' is NOT allowed here — admins are created manually in DB
    // You don't want anyone to register as admin through the public API

];

// ==============================================================
// loginRules — Validation for POST /api/auth/login
// ==============================================================
// Login validation is simpler — we just need valid format,
// actual credential verification happens in the service layer
const loginRules = [

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required'),
    // Note: we DON'T validate password strength here
    // Because an existing user might have a password set before our rules changed
    // Just check it's not empty — the bcrypt comparison will handle the rest

];

module.exports = { registerRules, loginRules };