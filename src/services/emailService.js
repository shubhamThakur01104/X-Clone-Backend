import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import { ENV } from '../util/env.js';
import { tokenRedis } from '../config/redis.config.js';
import { ApiError } from '../util/ApiError.js';
import { StatusCodes } from 'http-status-codes';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: ENV.EMAIL_USER,
    pass: ENV.EMAIL_PASS,
  },
});

const tokenGenerator = async (email) => {
  const token = jwt.sign({ email }, ENV.EMAIL_TOKEN_SECRET, {
    expiresIn: ENV.EMAIL_TOKEN_EXPIRY,
  });

  await tokenRedis.set(`VERIFY:${email}`, token, 'EX', 15 * 60);
  return token;
};

const sendMail = async (to, subject, html) => {
  try {
    const mailOptions = {
      from: 'aitestingforpersonal@gmail.com',
      to,
      subject,
      html,
    };
    await transporter.sendMail(mailOptions);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      'Failed to send email',
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const sendEmailVerificationMail = async (email) => {
  const token = await tokenGenerator(email);

  const subject = 'Verify your X-Clone account';

  const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        .container {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            border: 1px solid #e1e8ed;
            border-radius: 16px;
        }
        .logo {
            font-size: 32px;
            font-weight: 900;
            color: #1DA1F2;
            text-align: center;
            margin-bottom: 20px;
        }
        .content {
            color: #0f1419;
            line-height: 1.6;
        }
        .btn {
            display: block;
            width: fit-content;
            margin: 30px auto;
            padding: 12px 32px;
            background-color: #1DA1F2;
            color: white !important;
            text-decoration: none;
            border-radius: 9999px;
            font-weight: bold;
            font-size: 16px;
        }
        .footer {
            margin-top: 40px;
            font-size: 12px;
            color: #536471;
            text-align: center;
            border-top: 1px solid #eff3f4;
            padding-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">X</div>
        <div class="content">
            <h2 style="font-size: 24px; font-weight: 800;">Confirm your email address</h2>
            <p>Hey there!</p>
            <p>Thanks for joining the conversation on X-Clone. Before you start tweeting, we just need to confirm that this is your email address.</p>
            
            <a href="${ENV.BASE_URL}/api/v1/auth/verify-email?token=${token}" class="btn">Confirm Email</a>

            <p style="font-size: 14px; color: #536471;">If you didn't request this email, you can safely ignore it.</p>
        </div>
        <div class="footer">
            <p>Sent with ❤️ from Sonu's X-Clone Team</p>
            <p>Zirakpur, Punjab, India</p>
        </div>
    </div>
</body>
</html>
`;

  await sendMail(email, subject, html);
};

export const sendForgotPasswordMail = async (email) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  const subject = ' Reset your X account password';
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            .body-wrap {
                background-color: #f7f9f9;
                padding: 40px 0;
            }
            .container {
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                max-width: 500px;
                margin: 0 auto;
                background-color: #ffffff;
                padding: 32px;
                border-radius: 16px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.05);
            }
            .logo {
                font-size: 35px;
                font-weight: 900;
                color: #000000;
                text-align: center;
                margin-bottom: 24px;
            }
            .header {
                font-size: 22px;
                font-weight: 800;
                color: #0f1419;
                margin-bottom: 16px;
                text-align: center;
            }
            .otp-container {
                background-color: #f7f9f9;
                border: 2px dashed #e1e8ed;
                border-radius: 12px;
                padding: 20px;
                margin: 24px 0;
                text-align: center;
            }
            .otp-code {
                font-size: 32px;
                font-weight: 900;
                letter-spacing: 8px;
                color: #1DA1F2;
            }
            .warning {
                font-size: 13px;
                color: #536471;
                background-color: #fff9e6;
                padding: 12px;
                border-left: 4px solid #ffad1f;
                margin-top: 20px;
            }
            .footer {
                margin-top: 32px;
                font-size: 12px;
                color: #536471;
                text-align: center;
                line-height: 1.5;
            }
        </style>
    </head>
    <body>
        <div class="body-wrap">
            <div class="container">
                <div class="logo">X</div>
                <h1 class="header">Password reset request</h1>
                <p style="color: #536471; text-align: center;">
                    Someone requested a password reset for your account. If this was you, use the code below to set a new password.
                </p>
                
                <div class="otp-container">
                    <div style="font-size: 14px; color: #536471; margin-bottom: 8px;">Your verification code is:</div>
                    <div class="otp-code">${otp}</div>
                </div>

                <div class="warning">
                    <strong>Note:</strong> This code will expire in 10 minutes. Do not share this code with anyone. X employees will never ask for your password or OTP.
                </div>

                <div class="footer">
                    <p>If you didn't request this, you can ignore this email. Your password won't be changed.</p>
                    <p>© 2026 X-Clone Corp. Zirakpur, Punjab.</p>
                </div>
            </div>
        </div>
    </body>
    </html>
    `;

  await tokenRedis.set(`FORGOT:${email}`, otp, 'EX', 15 * 60);

  await sendMail(email, subject, html);
};
