const { ZodError } = require('zod');

const setRequestProperty = (req, key, value) => {
  try {
    req[key] = value;
  } catch {
    // Express 5 may expose query/params as getters.
  }

  // If assignment was ignored (Express 5 req.query), force-replace the property.
  if (req[key] !== value) {
    Object.defineProperty(req, key, {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }
};

const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (parsed.body !== undefined) setRequestProperty(req, 'body', parsed.body);
    if (parsed.query !== undefined) setRequestProperty(req, 'query', parsed.query);
    if (parsed.params !== undefined) setRequestProperty(req, 'params', parsed.params);

    next();
  } catch (error) {
    if (error instanceof ZodError) {
      const errors = error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    next(error);
  }
};

module.exports = validate;
