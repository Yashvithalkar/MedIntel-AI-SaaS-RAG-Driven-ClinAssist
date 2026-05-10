const errorHandler = (err, req, res, next) => {
  const statusCode = err.statuscode || res.statuscode || 500;

  console.error(`\n❌ [${req.method}] ${req.originalUrl}`);
  console.error(`   Status: ${statusCode}`);
  console.error(`   Message: ${err.message}`);

  if (process.env.NODE_ENV === "development") {
    console.error(`   Stack: ${err.stack}`);
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with this value already exists (duplicate entry)',
    });
  }

  // ER_NO_REFERENCED_ROW_2 = foreign key violation
  // (e.g. inserting a diagnosis with a non-existent patient_id)
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist',
    });
  }

  // --- 4. Handle JWT errors (thrown by jsonwebtoken library) ---
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token. Please log in again.',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired. Please log in again.',
    });
  }

  // --- 5. Handle express-validator errors (passed as array) ---
  // We format these in validate.js, but just in case
  if (err.isValidationError) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors,
    });
  }

  // --- 6. Default: send the error response ---
  // In production, hide internal error details from the client
  // We don't want to leak stack traces or DB queries to users
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Something went wrong. Please try again.',

    // Only include stack trace in development (NEVER in production)
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
  
};

module.exports = errorHandler;
