import { StatusCodes } from 'http-status-codes';
import {
  deleteUserService,
  getProfileService,
  loginUserService,
  logoutService,
  refreshAccessTokenService,
  registerUserService,
  resetPasswordService,
  sendForgotPasswordOtpService,
  sendVerificationEmailService,
  updatePasswordService,
  updateProfileService,
  verifyEmailTokenService,
  verifyForgotPasswordOtpService,
} from '../services/authService.js';
import { ApiResponse } from '../util/ApiResponse.js';
import { asyncHandler } from '../util/asyncHandler.js';

const cookieOptions = {
  httpOnly: true, // JS se access nahi hoga — XSS attack se bachata hai
  secure: true, // sirf HTTPS pe bhejega
  sameSite: 'strict', // CSRF attack se bachata hai
};

export const registerUser = asyncHandler(async (req, res) => {
  const profileImage = req.files?.profileImage?.[0];
  const coverImage = req.files?.coverImage?.[0];

  const result = await registerUserService({
    ...req.body,
    profileImageBuffer: profileImage?.buffer,
    coverImageBuffer: coverImage?.buffer,
  });

  const { user, accessToken, refreshToken } = result;

  return res
    .status(200)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json(new ApiResponse('User created Successfully.', StatusCodes.OK, user));
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const token =
    req.cookies?.refreshToken ||
    req.headers?.authorization?.split(' ')[1].trim();

  const { accessToken, refreshToken } = await refreshAccessTokenService(token);

  return res
    .status(StatusCodes.OK)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json(
      new ApiResponse('Access Token Refreshed Successfully', StatusCodes.OK)
    );
});

export const loginUser = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUserService(req.body);

  return res
    .status(200)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json(
      new ApiResponse('User login Successfully.', StatusCodes.OK, {
        user,
        accessToken,
        refreshToken,
      })
    );
});

export const logout = asyncHandler(async (req, res) => {
  const userId = req.user?._id;

  await logoutService(userId);

  return res
    .status(StatusCodes.OK)
    .clearCookie('accessToken', cookieOptions)
    .clearCookie('refreshToken', cookieOptions)
    .json(new ApiResponse('Logged out successfully', StatusCodes.OK));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profileImage = req.files?.profileImage?.[0];
  const coverImage = req.files?.coverImage?.[0];
  const userId = req.user?._id;

  const updatedProfile = await updateProfileService({
    ...req.body,
    userId,
    profileImageBuffer: profileImage?.buffer,
    coverImageBuffer: coverImage?.buffer,
  });

  const { updatedUserInfo } = updatedProfile;

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse(
        'Profile updated successfully',
        StatusCodes.OK,
        updatedUserInfo
      )
    );
});

export const updatePassword = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const currentPassword = req.body?.currentPassword;
  const newPassword = req.body?.newPassword;
  await updatePasswordService({ userId, currentPassword, newPassword });

  return res
    .status(StatusCodes.OK)
    .clearCookie('accessToken', cookieOptions)
    .clearCookie('refreshToken', cookieOptions)
    .json(
      new ApiResponse(
        'Password updated successfully, please login again.',
        StatusCodes.OK
      )
    );
});

export const deleteUser = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const password = req.body?.password;

  await deleteUserService({ userId, password });

  return res
    .status(StatusCodes.OK)
    .clearCookie('accessToken', cookieOptions)
    .clearCookie('refreshToken', cookieOptions)
    .json(new ApiResponse('User Account Deleted Successfully', StatusCodes.OK));
});

export const getProfile = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const { user } = await getProfileService(userId);

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('User profile fetched successfully', StatusCodes.OK, user)
    );
});

export const sendVerificationEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;

  await sendVerificationEmailService(email);

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Verification Email Sent Successfully', StatusCodes.OK)
    );
});

export const verifyEmailToken = asyncHandler(async (req, res) => {
  const token = req.query?.token;

  await verifyEmailTokenService(token);

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('Email verified successfully', StatusCodes.OK));
});

export const sendForgotPasswordOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;

  await sendForgotPasswordOtpService(email);

  return res
    .status(StatusCodes.OK)
    .json(
      new ApiResponse('Forgot Password mail sent successfully', StatusCodes.OK)
    );
});

export const verifyForgotPasswordOtp = asyncHandler(async (req, res) => {
  const { otp, email } = req.body;

  await verifyForgotPasswordOtpService(otp, email);

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('OTP verified Successfully', StatusCodes.OK));
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { newPassword, confirmPassword, email } = req.body;

  await resetPasswordService(newPassword, confirmPassword, email);

  return res
    .status(StatusCodes.OK)
    .json(new ApiResponse('Password reset successfully', StatusCodes.OK));
});
