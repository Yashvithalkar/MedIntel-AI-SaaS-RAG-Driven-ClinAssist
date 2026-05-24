// ==============================================================
// models/user.model.js — User Database Queries
// ==============================================================
//
// PURPOSE:
//   This file is the ONLY place that talks to the `users` table.
//   All SQL is written here — services/controllers never write raw SQL.
//
// ARCHITECTURE PATTERN (why we separate model from service):
//   controller.js  → handles HTTP (req, res)
//   service.js     → handles business logic (bcrypt, JWT)
//   model.js       → handles DB queries (SQL)
//
//   This separation means:
//   - If you switch from MySQL to PostgreSQL, only change model.js
//   - Business logic stays the same regardless of DB choice
//
// PARAMETERISED QUERIES (SQL injection prevention):
//   NEVER do this:
//     `SELECT * FROM users WHERE email = '${email}'`
//     If email = "x' OR '1'='1" → attacker reads entire DB
//
//   ALWAYS do this:
//     pool.query('SELECT * FROM users WHERE email = ?', [email])
//     The ? is a placeholder — mysql2 safely escapes the value
//     Even if email contains SQL, it's treated as a plain string
// ==============================================================

const pool = require('../config/db'); // MySQL connection pool
const { v4: uuidv4 } = require('uuid'); // generate unique UUIDs

// ==============================================================
// findByEmail — used during login to find the user
// ==============================================================
// Returns the full user row (including password_hash for comparison)
// We strip password_hash before sending to client — done in service layer
const findByEmail = async (email) => {
  const sql = `
    SELECT id, name, email, password_hash, role, is_active, created_at
    FROM users
    WHERE email = ?
    LIMIT 1
  `;
  // pool.query returns [rows, fields]
  // rows = array of matching records
  // LIMIT 1 means rows has 0 or 1 items
  const [rows] = await pool.query(sql, [email]);

  // rows[0] = first result, or undefined if no match
  return rows[0] || null; // return null explicitly (clearer than undefined)
};

// ==============================================================
// findById — used in auth middleware to verify user still exists
// ==============================================================
const findById = async (id) => {
  const sql = `
    SELECT id, name, email, role, is_active, created_at
    FROM users
    WHERE id = ?
    LIMIT 1
  `;
  // Note: password_hash NOT selected — we never need it just to check identity
  const [rows] = await pool.query(sql, [id]);
  return rows[0] || null;
};

// ==============================================================
// createUser — inserts a new user row
// ==============================================================
// Returns the newly created user object (without password_hash)
const createUser = async ({ name, email, password_hash, role = 'patient' }) => {

  // Generate a UUID for the primary key
  // uuidv4() → '550e8400-e29b-41d4-a716-446655440000'
  const id = uuidv4();

  const sql = `
    INSERT INTO users (id, name, email, password_hash, role)
    VALUES (?, ?, ?, ?, ?)
  `;

  // pool.query for INSERT returns [ResultSetHeader, fields]
  // ResultSetHeader = { affectedRows: 1, insertId: 0, ... }
  // insertId is 0 because we're using UUID (not auto-increment integer)
  await pool.query(sql, [id, name, email, password_hash, role]);

  // Return the user data (without password_hash — never expose it)
  // We don't do a SELECT after INSERT to save a DB round-trip
  return { id, name, email, role };
};

// ==============================================================
// emailExists — quick check before registration
// ==============================================================
// Returns true if email is already taken, false if free
const emailExists = async (email) => {
  const sql = 'SELECT id FROM users WHERE email = ? LIMIT 1';
  const [rows] = await pool.query(sql, [email]);
  return rows.length > 0; // true = exists, false = free
};

// ==============================================================
// updateUser — update name or other profile fields
// (password change needs its own function for security)
// ==============================================================
const updateUser = async (id, { name }) => {
  const sql = `
    UPDATE users
    SET name = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;
  const [result] = await pool.query(sql, [name, id]);
  return result.affectedRows > 0; // true = updated, false = user not found
};

// ==============================================================
// findAllByRole(role) — list all users of a given role
// Week 2, Day 1
// ==============================================================
//
// CALLED BY:
//   GET /api/doctor/patients
//   Doctor dashboard needs to list every registered patient.
//
// WHY role IS A PARAMETER (not hardcoded 'patient'):
//   Makes the function reusable:
//     findAllByRole('patient') → all patients
//     findAllByRole('doctor')  → all doctors (admin might need this)
//   Single function, multiple use cases. DRY principle.
//
// JOINS patient_records:
//   LEFT JOIN — patient may not have filled their profile yet.
//   We still show them in the list (profile data just shows null).
//
//   COUNT(d.id) AS diagnosis_count:
//   Counts how many diagnoses each patient has.
//   Shown on doctor dashboard as a quick overview.
//   Uses LEFT JOIN so patients with 0 diagnoses still appear.
//
// GROUP BY:
//   Required because of COUNT() — each user.id gets one summary row.
//   Without GROUP BY, MySQL would error or return one row total.
//
// RETURNS:
//   Array of user objects (empty array if no users with that role).
//   Each object has:
//     id, name, email, created_at        (from users)
//     blood_group, chronic_conditions    (from patient_records, nullable)
//     diagnosis_count                    (from diagnoses count)
// ==============================================================
const findAllByRole = async (role) => {
  const sql = `
    SELECT
      u.id,
      u.name,
      u.email,
      u.is_active,
      u.created_at,

      -- Medical snapshot (null if patient hasn't filled profile yet)
      pr.blood_group,
      pr.chronic_conditions,
      pr.date_of_birth,

      -- How many diagnoses this patient has submitted
      -- COUNT returns 0 even if no diagnoses (because of LEFT JOIN)
      COUNT(d.id) AS diagnosis_count,

      -- How many are still pending review
      -- SUM with CASE: count only rows where status = 'pending'
      -- Returns 0 if none pending (COALESCE handles NULL from empty COUNT)
      COALESCE(
        SUM(CASE WHEN d.status = 'pending' THEN 1 ELSE 0 END),
        0
      ) AS pending_count

    FROM users u

    -- Patient may not have created their medical profile yet
    LEFT JOIN patient_records pr ON u.id = pr.user_id

    -- Patient may not have submitted any diagnoses yet
    LEFT JOIN diagnoses d ON u.id = d.patient_id

    WHERE u.role = ?
      AND u.is_active = TRUE

    -- GROUP BY required because of COUNT() and SUM()
    -- One row per user, with aggregated diagnosis counts
    GROUP BY
      u.id,
      u.name,
      u.email,
      u.is_active,
      u.created_at,
      pr.blood_group,
      pr.chronic_conditions,
      pr.date_of_birth

    ORDER BY u.name ASC
  `;

  const [rows] = await pool.query(sql, [role]);
  return rows; // always an array, even if empty
};

// ==============================================================
// findByIdWithRecord(userId) — user + their medical record
// Week 2 — doctor views a specific patient's full profile
// ==============================================================
//
// CALLED BY:
//   GET /api/doctor/patients/:id/records
//   Doctor clicks on a specific patient to view full details.
//
// COMBINES:
//   users table + patient_records table in one query
//   Doctor gets everything in a single DB round-trip
// ==============================================================
const findByIdWithRecord = async (userId) => {
  const sql = `
    SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.is_active,
      u.created_at    AS registered_at,

      pr.date_of_birth,
      pr.blood_group,
      pr.gender,
      pr.allergies,
      pr.chronic_conditions,
      pr.current_medications,
      pr.emergency_contact_name,
      pr.emergency_contact_phone,
      pr.updated_at   AS profile_updated_at

    FROM users u
    LEFT JOIN patient_records pr ON u.id = pr.user_id
    WHERE u.id = ?
    LIMIT 1
  `;

  const [rows] = await pool.query(sql, [userId]);
  return rows[0] || null;
};

module.exports = {
  findByEmail,
  findById,
  createUser,
  emailExists,
  updateUser,
  findAllByRole,       // Week 2: doctor lists patients
  findByIdWithRecord,  // Week 2: doctor views one patient's full profile
};