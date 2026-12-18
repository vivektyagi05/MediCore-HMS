import { asyncHandler } from "../middleware/asyncHandler.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { validateGoogleLogin } from "../validations/authValidation.js";
import { authenticateWithGoogle } from "../services/googleAuthService.js";

export const googleLogin = asyncHandler(async (req, res) => {
  const validation = validateGoogleLogin(req.body);
  if (!validation.isValid) {
    throw new AppError("Validation failed", 400, validation.errors);
  }

  const result = await authenticateWithGoogle({
    credential: req.body.credential,
    reqMeta: {
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    },
  });

  res.status(200).json({
    success: true,
    data: result,
    message: result.isNewUser ? "Account created with Google" : "Signed in with Google",
  });
});
