import { AppError } from '../utils/apiResponse.js';

export const validate = (schema, source = 'body') => {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const formattedErrors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new AppError(
          formattedErrors[0]?.message || 'Validation failed',
          400,
          formattedErrors
        )
      );
    }
    req[source] = result.data;
    next();
  };
};
