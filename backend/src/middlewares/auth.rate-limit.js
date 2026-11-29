import rateLimit from "express-rate-limit";
const rateLimitHandler = (req, res) => {
  return res.status(429).json({
    success: false,
    message: "Too many attempts. Please try again later.",
  });
};


const createAuthLimiter = ({
  windowMs,
  limit,
}) => {
  return rateLimit({
    windowMs,
    limit,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    handler: rateLimitHandler,

    skip: (req) => req.method === "OPTIONS",
  });
};

export const loginLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
});



export const registerLimiter = createAuthLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
});



export const verificationLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
});


export const forgotPasswordLimiter = createAuthLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
});


export const resetPasswordLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
});


export const refreshLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
});