const ApiError = require('../utils/ApiError');

const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    const firstMsg = details[0]?.message || 'Invalid request input.';
    return next(new ApiError(400, firstMsg, details));
  }
  req[source] = result.data;
  return next();
};

module.exports = { validate };
