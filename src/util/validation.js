import { ApiError } from './ApiError.js';
import mongoose from 'mongoose';
import { StatusCodes } from 'http-status-codes';

export const validateString = (
  value,
  fieldName,
  minLength = 2,
  maxLength = 500
) => {
  if (!value || typeof value !== 'string' || value.trim() === '') {
    throw new ApiError(
      `${fieldName} is required and cannot be empty`,
      StatusCodes.BAD_REQUEST
    );
  }
  if (/<[^>]*>/.test(value)) {
    throw new ApiError(
      `${fieldName} cannot contain HTML tags`,
      StatusCodes.BAD_REQUEST
    );
  }
  if (value.trim().length < minLength) {
    throw new ApiError(
      `${fieldName} must be at least ${minLength} characters`,
      StatusCodes.BAD_REQUEST
    );
  }
  if (value.trim().length > maxLength) {
    throw new ApiError(
      `${fieldName} cannot exceed ${maxLength} characters`,
      StatusCodes.BAD_REQUEST
    );
  }
  return value.trim();
};

export const validateEmail = (email) => {
  validateString(email, 'Email');
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new ApiError('Invalid email format', StatusCodes.BAD_REQUEST);
  }
  return email.toLowerCase().trim();
};

export const validatePassword = (password) => {
  validateString(password, 'Password');
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,50}$/;
  if (!passwordRegex.test(password)) {
    throw new ApiError(
      'Password must be 8-50 characters, include uppercase, lowercase and a number',
      StatusCodes.BAD_REQUEST
    );
  }
  return password;
};

export const validateUsername = (userName) => {
  validateString(userName, 'Username');
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  if (!usernameRegex.test(userName)) {
    throw new ApiError(
      'Username must be 3-20 characters, only letters, numbers and underscores',
      StatusCodes.BAD_REQUEST
    );
  }

  return userName.trim();
};

export const validateContactNo = (contactNo) => {
  validateString(contactNo, 'Contact number');
  const contactRegex = /^\+?[\d\s-]{10,15}$/;
  if (!contactRegex.test(contactNo)) {
    throw new ApiError('Invalid contact number', StatusCodes.BAD_REQUEST);
  }
  return contactNo.trim();
};

export const validateObjectId = (id, fieldName = 'ID') => {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new ApiError(`${fieldName} is not  valid`, StatusCodes.BAD_REQUEST);
  }
  return id;
};

export const validateAge = (age) => {
  if (!age || typeof age !== 'number') {
    throw new ApiError('Age is required', StatusCodes.BAD_REQUEST);
  }
  if (age < 13 || age > 100) {
    throw new ApiError(
      'Age must be between 13 and 100',
      StatusCodes.BAD_REQUEST
    );
  }
  return age;
};

export const validateRole = (role) => {
  const allowedRoles = ['user', 'admin'];
  if (!allowedRoles.includes(role)) {
    throw new ApiError('Invalid role', StatusCodes.BAD_REQUEST);
  }
  return role;
};
