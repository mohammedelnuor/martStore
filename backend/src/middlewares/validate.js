
const validate = (schema, property = "body") => {
  return (req, res, next) => {
    // Ensure the requested property is supported.
    const allowedProperties = [
      "body",
      "query",
      "params",
    ];

    if (!allowedProperties.includes(property)) {
      return next(
        new Error("Invalid validation property configuration.")
      );
    }

    // Validate request data using Zod.
    const result = schema.safeParse(req[property]);

    if (!result.success) {
      const error = new Error(
        "Request validation failed."
      );

      error.statusCode = 422;

      error.details = result.error.issues.map(
        (issue) => ({
          field: issue.path.join("."),
          message: issue.message,
          code: issue.code,
        })
      );

      return next(error);
    }

  
    req[property] = result.data;

    next();
  };
};

export default validate;