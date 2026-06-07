// ==============================================================
// middleware/auth.js — JWT Authentication Middleware
// ==============================================================
//
// PURPOSE:
//   Protects routes from unauthenticated access.
//   Every protected route runs this first. If JWT is missing or
//   invalid, request is rejected. If valid, req.user is populated
//   so controllers know who is making the request.
//
// HOW JWT COOKIE AUTH WORKS (vs. Bearer token):
//   Bearer token: client stores JWT in localStorage → sends in
//                 Authorization header → vulnerable to XSS attacks
//                 (malicious JS can steal it from localStorage)
//
//   httpOnly Cookie: JWT stored in a cookie the browser can't
//                    read with JS → XSS-safe → browser sends it
//                    automatically with every request
//
// REQUEST FLOW:
//   Client → [auth.js] → [rbac.js] → controller
//              ↓ fails
//            401 Unauthorized
//
// USAGE IN ROUTES:
//   const auth = require('../middleware/auth');
//   router.get('/profile', auth, profileController);
//   //                     ↑ auth runs before profileController
// ==============================================================

const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {

  // --- Step 1: Extract the JWT from the httpOnly cookie ---
  // req.cookies is populated by the cookie-parser middleware (set up in index.js)
  // If cookie-parser wasn't loaded, req.cookies would be undefined
  const token = req.cookies?.token; // ?. = optional chaining (safe if cookies undefined)

  // --- Step 2: Check if token exists ---
  if (!token) {
    // 401 Unauthorized = "I don't know who you are, please log in"
    // (403 Forbidden = "I know who you are, but you can't do this")
    const error = new Error('No token provided. Please log in.');
    error.statusCode = 401;
    return next(error); // pass to errorHandler
  }

  // --- Step 3: Verify token signature + expiry ---
  // jwt.verify() does two things:
  //   a) Checks the signature using JWT_SECRET (was this token created by us?)
  //   b) Checks the exp claim (has this token expired?)
  // Throws JsonWebTokenError if signature invalid
  // Throws TokenExpiredError if token is past expiry
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // --- Step 4: Attach decoded payload to req.user ---
    // decoded contains what we put in when signing: { id, role, iat, exp }
    // iat = "issued at" timestamp, exp = expiry timestamp (added by jwt.sign)
    // Now any controller after this middleware can access req.user
    req.user = {
      id:   decoded.id,    // user's UUID from DB
      role: decoded.role,  // 'patient' | 'doctor' | 'admin'
    };

    // --- Step 5: Pass control to next middleware (rbac or controller) ---
    next();

  } catch (err) {
    // jwt.verify() threw — token is invalid or expired
    // Pass to errorHandler which handles JsonWebTokenError + TokenExpiredError
    return next(err);
  }
};

module.exports = auth;