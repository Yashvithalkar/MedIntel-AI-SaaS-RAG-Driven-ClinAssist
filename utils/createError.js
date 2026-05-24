const createError = (statusCode, message) => {
  const error = new Error(message);
 
  // Attach statusCode to the error object
  // errorHandler middleware reads this: err.statusCode || 500
  error.statusCode = statusCode;
 
  return error;
};
 
module.exports = createError;
