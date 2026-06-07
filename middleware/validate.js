const { validationResult } = require("express-validator");

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    return next();
  }

  const formattedErrors = errors.array().map((err) => ({
    field: err.path, // which field failed (e.g. 'email', 'password')
    message: err.msg, // the error message we defined in validator
  }));

  return res.status(422).json({
    success: false,
    message: "Validation failed. Please check the fields below.",
    errors: formattedErrors,
  });
};

module.exports = validate;
