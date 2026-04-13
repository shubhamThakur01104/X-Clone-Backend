import { StatusCodes } from 'http-status-codes';
import { User } from '../models/user.model.js';
import { ApiError } from '../util/ApiError.js';
import {
  validateAge,
  validateContactNo,
  validateEmail,
  validateObjectId,
  validatePassword,
  validateString,
  validateUsername,
} from '../util/validation.js';
import { addToBloomFilter, checkBloomFilter } from '../util/bloomFilter.js';
import { updateImage, uploadToCloudinary } from '../util/cloudinary.js';
import {
  authRedis,
  bannedUserRedis,
  tokenRedis,
} from '../config/redis.config.js';
import jwt from 'jsonwebtoken';
import { ENV } from '../util/env.js';
import {
  sendEmailVerificationMail,
  sendForgotPasswordMail,
} from './emailService.js';

export const registerUserService = async (data) => {
  try {
    const {
      fullName,
      email,
      contactNo,
      userName,
      age,
      bio,
      password,
      coverImageBuffer,
      profileImageBuffer,
    } = data;

    const validatedEmail = validateEmail(email);
    const validatedContactNo = validateContactNo(contactNo);
    const validatedUsername = validateUsername(userName);
    const validatedAge = validateAge(age);
    const validatedPassword = validatePassword(password);

    let { firstName, lastName } = fullName;
    const validatedFirstName = validateString(firstName, 'Firstname', 2, 20);
    let validatedLastName;
    if (lastName) {
      validatedLastName = validateString(lastName, 'Lastname', 1, 20);
    }
    let validatedBio;
    if (bio) {
      validatedBio = validateString(bio, 'Bio', 1, 100);
    }

    let coverImage;
    let profileImage;
    let coverImage_public_id;
    let profileImage_public_id;

    if (coverImageBuffer) {
      const result = await uploadToCloudinary(coverImageBuffer);
      if (result.success) {
        coverImage = result.data.url;
        coverImage_public_id = result.data.public_id;
      } else {
        throw new ApiError(
          'Profile image upload failed',
          StatusCodes.INTERNAL_SERVER_ERROR
        );
      }
    }

    if (profileImageBuffer) {
      const result = await uploadToCloudinary(profileImageBuffer);
      if (result.success) {
        profileImage = result.data.url;
        profileImage_public_id = result.data.public_id;
      } else {
        throw new ApiError(
          'Profile image upload failed',
          StatusCodes.INTERNAL_SERVER_ERROR
        );
      }
    }

    const userInfo = {
      fullName: {
        firstName: validatedFirstName,
        lastName: validatedLastName,
      },
      email: validatedEmail,
      contactNo: validatedContactNo,
      userName: validatedUsername,
      age: validatedAge,
      bio: validatedBio,
      password: validatedPassword,
      coverImage,
      coverImage_public_id,
      profileImage,
      profileImage_public_id,
    };

    const isUsernameAlreadyExist = await checkBloomFilter(
      'username',
      validatedUsername
    );
    const isContactNoAlreadyExist = await checkBloomFilter(
      'contactNo',
      validatedContactNo
    );

    if (isUsernameAlreadyExist) {
      const isUsernameExist = await User.findOne({
        username: validatedUsername,
      });

      if (isUsernameExist) {
        throw new ApiError('Username already exist', StatusCodes.CONFLICT);
      }
    }

    if (isContactNoAlreadyExist) {
      const isContactNoExist = await User.findOne({
        contactNo: validatedContactNo,
      });

      if (isContactNoExist) {
        throw new ApiError('User already exist', StatusCodes.CONFLICT);
      }
    }

    const isEmailVerified = await tokenRedis.get(`VERIFIED:${validatedEmail}`);

    if (!isEmailVerified) {
      throw new ApiError('Email not verified', StatusCodes.FORBIDDEN);
    }

    const user = await User.create(userInfo);

    await tokenRedis.del(`VERIFIED:${validatedEmail}`);
    await addToBloomFilter('username', validatedUsername);
    await addToBloomFilter('email', validatedEmail);
    await addToBloomFilter('contactNo', validatedContactNo);

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save();

    await authRedis.set(
      `refreshToken:${user._id}`,
      refreshToken,
      'EX',
      7 * 24 * 60 * 60
    );

    return { user: user.toSafeObject(), accessToken, refreshToken };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const refreshAccessTokenService = async (token) => {
  try {
    if (!token)
      throw new ApiError('Refresh token is required', StatusCodes.UNAUTHORIZED);

    const data = jwt.verify(token, ENV.REFRESH_TOKEN_SECRET);

    const cachedToken = await authRedis.get(`refreshToken:${data._id}`);

    if (!cachedToken) {
      throw new ApiError('Invalid refresh token', StatusCodes.UNAUTHORIZED);
    }

    const user = await User.findById(data._id);

    if (!user) throw new ApiError('User not found', StatusCodes.NOT_FOUND);

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save();

    await authRedis.set(
      `refreshToken:${user._id}`,
      refreshToken,
      'EX',
      7 * 24 * 60 * 60
    );

    return { accessToken, refreshToken };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'TokenExpiredError')
      throw new ApiError('Refresh token expired', StatusCodes.UNAUTHORIZED);
    if (error.name === 'JsonWebTokenError')
      throw new ApiError('Invalid refresh token', StatusCodes.UNAUTHORIZED);
    throw new ApiError(error.message, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const loginUserService = async (data) => {
  try {
    const { email, contactNo, userName, password } = data;

    if (!email && !contactNo && !userName) {
      throw new ApiError('All fields are required', StatusCodes.BAD_REQUEST);
    }

    if (!password) {
      throw new ApiError('Password is required', StatusCodes.BAD_REQUEST);
    }
    const loginData = {};
    if (email) {
      const validatedEmail = validateEmail(email);
      loginData.email = validatedEmail;
    }
    if (contactNo) {
      const validatedContactNo = validateContactNo(contactNo);
      loginData.contactNo = validatedContactNo;
    }
    if (userName) {
      const validatedUserName = validateUsername(userName);
      loginData.userName = validatedUserName;
    }

    const validatedPassword = validatePassword(password);

    const user = await User.findOne(loginData);

    if (!user) {
      throw new ApiError('Invalid Credentials', StatusCodes.UNAUTHORIZED);
    }

    const isPasswordCorrect = await user.comparePassword(validatedPassword);

    if (!isPasswordCorrect) {
      throw new ApiError('Invalid Credentials', StatusCodes.UNAUTHORIZED);
    }

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save();

    await authRedis.set(
      `refreshToken:${user._id}`,
      refreshToken,
      'EX',
      7 * 24 * 60 * 60
    );

    return { user: user.toSafeObject(), accessToken, refreshToken };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const logoutService = async (userId) => {
  const isUserIdValid = validateObjectId(userId, 'User ID');

  const user = await User.findById(isUserIdValid);

  if (!user) {
    throw new ApiError('User not found', StatusCodes.NOT_FOUND);
  }

  user.refreshToken = null;

  await user.save();

  await authRedis.del(`refreshToken:${user._id}`);
};

export const updateProfileService = async (data) => {
  try {
    const { fullName, age, bio, coverImageBuffer, profileImageBuffer, userId } =
      data;

    const isUserIdValid = validateObjectId(userId, 'User ID');

    const user = await User.findById(isUserIdValid);

    if (!user) {
      throw new ApiError('User not found.', StatusCodes.NOT_FOUND);
    }

    if (fullName) {
      let { firstName, lastName } = fullName;

      if (firstName) {
        let validatedFirstName = validateString(firstName, 'First Name');
        user.fullName.firstName = validatedFirstName;
      }
      if (lastName) {
        let validatedLastName = validateString(lastName, 'Last Name');
        user.fullName.lastName = validatedLastName;
      }
    }

    if (bio) {
      let validatedBio = validateString(bio, 'Bio', 0);
      user.bio = validatedBio;
    }
    if (age) {
      let validatedAge = validateAge(age);
      user.age = validatedAge;
    }

    if (coverImageBuffer) {
      let result;

      if (!user.coverImage_public_id) {
        result = await uploadToCloudinary(coverImageBuffer);
      } else {
        result = await updateImage(coverImageBuffer, user.coverImage_public_id);
      }

      if (result.success) {
        user.coverImage = result.data.url;
        user.coverImage_public_id = result.data.public_id;
      } else {
        throw new ApiError(
          'Profile image updation failed',
          StatusCodes.INTERNAL_SERVER_ERROR
        );
      }
    }

    if (profileImageBuffer) {
      let result;

      if (!user.profileImage_public_id) {
        result = await uploadToCloudinary(profileImageBuffer);
      } else {
        result = await updateImage(
          profileImageBuffer,
          user.profileImage_public_id
        );
      }
      if (result.success) {
        user.profileImage = result.data.url;
        user.profileImage_public_id = result.data.public_id;
      } else {
        throw new ApiError(
          'Profile image updation failed',
          StatusCodes.INTERNAL_SERVER_ERROR
        );
      }
    }

    await user.save();

    return { updatedUserInfo: user.toSafeObject() };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const updatePasswordService = async (data) => {
  try {
    const { currentPassword, newPassword, userId } = data;

    if (!currentPassword || !newPassword) {
      throw new ApiError('All Fields are required', StatusCodes.BAD_REQUEST);
    }

    const isUserIdValid = validateObjectId(userId, 'User ID');

    let validatedCurrentPassword;
    let validatedNewPassword;

    if (currentPassword) {
      validatedCurrentPassword = validatePassword(currentPassword);
    }
    if (newPassword) {
      validatedNewPassword = validatePassword(newPassword);
    }

    const user = await User.findById(isUserIdValid);

    if (!user) {
      throw new ApiError('User not found', StatusCodes.NOT_FOUND);
    }

    const isPasswordCorrect = await user.comparePassword(
      validatedCurrentPassword
    );

    if (!isPasswordCorrect) {
      throw new ApiError('Invalid Credentials', StatusCodes.BAD_REQUEST);
    }

    user.password = validatedNewPassword;
    user.markModified('password');
    user.passwordVersion += 1;
    await user.save();

    await authRedis.del(`refreshToken:${user._id}`);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const deleteUserService = async (data) => {
  try {
    const { password, userId } = data;
    const isUserIdValid = validateObjectId(userId, 'User ID');
    if (!password) {
      throw new ApiError('Password must required', StatusCodes.BAD_REQUEST);
    }

    const user = await User.findById(isUserIdValid);

    if (!user) {
      throw new ApiError('User not Found', StatusCodes.NOT_FOUND);
    }

    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      throw new ApiError('Password Incorrect.', StatusCodes.BAD_REQUEST);
    }

    user.isActive = false;

    await user.save();

    await authRedis.del(`refreshToken:${user._id}`);
    await bannedUserRedis.set(`Banned:${user._id}`, user._id);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const getProfileService = async (userId) => {
  try {
    const isUserIdValid = validateObjectId(userId, 'User ID');

    const user = await User.findById(isUserIdValid);

    if (!user) {
      throw new ApiError('User not found', StatusCodes.NOT_FOUND);
    }

    return { user: user.toSafeObject() };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const verifyEmailTokenService = async (token) => {
  try {
    const validToken = validateString(token, 'Email Verification Token');

    const { email } = jwt.decode(validToken, ENV.EMAIL_TOKEN_SECRET);

    const isTokenExist = await tokenRedis.get(`VERIFY:${email}`);

    if (!isTokenExist) {
      throw new ApiError('Invalid or expired token', StatusCodes.UNAUTHORIZED);
    }

    if (isTokenExist !== validToken) {
      throw new ApiError('Invalid token', StatusCodes.UNAUTHORIZED);
    }

    await tokenRedis.del(`VERIFY:${email}`);
    await tokenRedis.set(`VERIFIED:${email}`, email, 'EX', 15 * 60);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const sendVerificationEmailService = async (email) => {
  try {
    const validatedEmail = validateEmail(email);

    const isEmailAlreadyExist = await checkBloomFilter('email', validatedEmail);

    if (isEmailAlreadyExist) {
      const isEmailExist = await User.findOne({
        email: validatedEmail,
      });
      if (isEmailExist) {
        throw new ApiError('User already exist', StatusCodes.CONFLICT);
      }
    }

    await sendEmailVerificationMail(validatedEmail);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const sendForgotPasswordOtpService = async (email) => {
  try {
    const validatedEmail = validateEmail(email);

    await sendForgotPasswordMail(validatedEmail);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const verifyForgotPasswordOtpService = async (otp, email) => {
  try {
    const validatedOtp = validateString(otp, 'Validate otp');
    const validatedEmail = validateEmail(email);

    const isOtpValid = await tokenRedis.get(`FORGOT:${validatedEmail}`);

    if (!isOtpValid) {
      throw new ApiError('Invalid or expired OTP', StatusCodes.UNAUTHORIZED);
    }

    if (validatedOtp !== isOtpValid) {
      throw new ApiError('Invalid OTP', StatusCodes.UNAUTHORIZED);
    }

    await tokenRedis.set(
      `RESET_PASSWORD:${validatedEmail}`,
      'true',
      'EX',
      15 * 60
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const resetPasswordService = async (
  newPassword,
  confirmPassword,
  email
) => {
  try {
    if (newPassword !== confirmPassword) {
      throw new ApiError('Password does not match', StatusCodes.BAD_REQUEST);
    }

    const validatedPassword = validatePassword(newPassword);
    const validatedEmail = validateEmail(email);

    const isOtpVerified = await tokenRedis.get(
      `RESET_PASSWORD:${validatedEmail}`
    );

    if (!isOtpVerified) {
      throw new ApiError('OTP not verified', StatusCodes.UNAUTHORIZED);
    }

    const user = await User.findOne({ email: validatedEmail });
    user.password = validatedPassword;
    user.markModified('password');
    user.passwordVersion += 1;
    await user.save();

    await tokenRedis.del(`RESET_PASSWORD:${validatedEmail}`);
  } catch (error) {
    if (error instanceof ApiError) throw error;

    throw new ApiError(
      'Internal Server Error',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};
