import express from 'express';
import {
  deleteUser,
  getProfile,
  loginUser,
  logout,
  refreshAccessToken,
  registerUser,
  resetPassword,
  sendForgotPasswordOtp,
  sendVerificationEmail,
  updatePassword,
  updateProfile,
  verifyEmailToken,
  verifyForgotPasswordOtp,
} from '../controllers/authController.js';
import { handleUploadError, upload } from '../middlewares/multer.middleware.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { isUserActive } from '../middlewares/isUserActive.middleware.js';
import {
  SignupLimiter,
  LoginLimiter,
  ForgotPasswordLimiter,
  resetPasswordLimiter,
} from '../middlewares/limiter.middleware.js';

const authRouter = express.Router();

authRouter.route('/signup').post(
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  handleUploadError,
  SignupLimiter,
  registerUser
);

authRouter.route('/verify').post(SignupLimiter, sendVerificationEmail);
authRouter.route('/verify-email').get(verifyEmailToken);

authRouter.route('/refresh-token').post(refreshAccessToken);
authRouter.route('/login').post(LoginLimiter, loginUser);
authRouter.route('/logout').get(authMiddleware, logout);

authRouter.route('/update-profile').patch(
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  handleUploadError,
  authMiddleware,
  isUserActive,
  updateProfile
);

authRouter
  .route('/forgot-password')
  .post(ForgotPasswordLimiter, sendForgotPasswordOtp);
authRouter
  .route('/forgot-password/verify-otp')
  .post(ForgotPasswordLimiter, verifyForgotPasswordOtp);
authRouter
  .route('/forgot-password/reset')
  .post(resetPasswordLimiter, resetPassword);
authRouter
  .route('/change-password')
  .patch(authMiddleware, isUserActive, updatePassword);
authRouter.route('/delete').delete(authMiddleware, isUserActive, deleteUser);

authRouter.route('/me').get(authMiddleware, isUserActive, getProfile);

export default authRouter;
