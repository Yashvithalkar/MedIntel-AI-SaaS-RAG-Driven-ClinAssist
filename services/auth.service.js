const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/user.model");

// ==============================================================
// REGISTER — create a new user account
// ==============================================================
const register = async ({ name, email, password, role }) => {
  // --- Step 1: Check if email already registered ---
  const exists = await UserModel.emailExists(email);
  if (exists) {
    // Throw a custom error with statusCode attached
    // errorHandler middleware reads error.statusCode
    const error = new Error("An account with this email already exists");
    error.statusCode = 409; // 409 Conflict
    throw error;
  }

  // --- Step 2: Hash the password ---
  // NEVER store plain text passwords.
  // bcrypt.hash(plainPassword, saltRounds)
  // saltRounds = 12: each hash costs ~250ms (intentionally slow)
  // The salt is automatically generated and embedded in the hash:
  // '$2a$12$LQv3c1yqBW...'  ← the $12$ part is the salt rounds
  const SALT_ROUNDS = 12;
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  // --- Step 3: Save user to DB ---
  // Model handles UUID generation and INSERT
  const user = await UserModel.createUser({
    name,
    email,
    password_hash,
    role: role || "patient", // default to patient if not specified
  });

  // --- Step 4: Return the new user (without password_hash) ---
  // model.createUser already strips password_hash from return value
  return user;
};

// ==============================================================
// LOGIN — verify credentials and return a signed JWT
// ==============================================================
const login = async ({ email, password }) => {
  // --- Step 1: Find user by email ---
  // findByEmail returns full row including password_hash (needed to compare)
  const user = await UserModel.findByEmail(email);

  // If no user found, throw generic error
  // IMPORTANT: don't say "email not found" — that tells attackers
  // which emails are registered. Always say "invalid credentials".
  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // --- Step 2: Check if account is active ---
  if (!user.is_active) {
    const error = new Error(
      "Your account has been deactivated. Contact support.",
    );
    error.statusCode = 403;
    throw error;
  }

  // --- Step 3: Compare password with stored hash ---
  // bcrypt.compare(plainText, hash) → true or false
  // Even though we know which user it is (email matched),
  // we still need to verify they know the correct password
  const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordCorrect) {
    // Same generic message as "user not found" — intentional
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // --- Step 4: Sign a JWT ---
  // jwt.sign(payload, secret, options) → token string
  //
  // What to put in payload:
  //   - id and role: needed for auth + rbac middleware
  //   - DON'T put sensitive data (email, password_hash, personal info)
  //     because JWT payload is base64-encoded, NOT encrypted
  //     Anyone can decode it (but not forge it without the secret)
  //
  // expiresIn: '7d' → token expires in 7 days
  //   After expiry, jwt.verify() throws TokenExpiredError
  //   User must log in again to get a new token
  const token = jwt.sign(
    {
      id: user.id, // UUID
      role: user.role, // 'patient' | 'doctor' | 'admin'
      name: user.name,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    },
  );

  // --- Step 5: Return token + safe user data ---
  // We return the token so the controller can set it as a cookie
  // We strip password_hash from user data before returning
  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };

  return { token, user: safeUser };
};

// ==============================================================
// GET ME — return current user data (used for /api/auth/me)
// ==============================================================
// At this point auth middleware already ran, req.user is populated.
// We just fetch fresh data from DB (in case name/role was updated)
const getMe = async (userId) => {
  const user = await UserModel.findById(userId);

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  return user; // already stripped of password_hash in model
};

module.exports = { register, login, getMe };
