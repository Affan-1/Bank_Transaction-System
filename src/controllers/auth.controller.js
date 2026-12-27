const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const emailService = require("../services/email.service");
const tokenBlackListModel = require("../models/blackList.model");

/**
 * userRegisterController
 * POST /api/auth/register
 */

async function userRegisterController(req, res) {
  const { username, email, password } = req.body;

  const isUserAlreadyExist = await userModel.findOne({
    email: email,
  });

  if (isUserAlreadyExist) {
    return res.status(422).json({
      message: "User Already exist with email",
      status: "failed",
    });
  }

  const user = await userModel.create({
    username,
    email,
    password,
  });

  const token = jwt.sign(
    {
      userId: user._id,
    },
    process.env.JWT_SECRET,
  );

  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
  });

 emailService
  .sendRegistrationEmail(user.email, user.username)
  .catch((err) => console.log("Email error:", err.message));

  return res.status(201).json({
    message: "User Register Successfully",
    user: {
      _id: user._id,
      username: user.username,
      email: user.email,
    },
  });
}

/**
 * - userLoginController
 * - Post /api/auth/login
 */
async function userLoginController(req, res) {
  const { email, password } = req.body;

  const user = await userModel
    .findOne({
      email,
    })
    .select("+password");

  if (!user) {
    return res.status(401).json({
      message: "Password or Email is Invalid",
    });
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    return res.status(401).json({
      message: "Password or Email is Invalid",
    });
  }

  const token = jwt.sign(
    {
      userId: user._id,
    },
    process.env.JWT_SECRET,
  );

  res.cookie("token", token);

  return res.status(200).json({
    message: "User Login Successfully",
    user: {
      _id: user._id,
      username: user.username,
      email: user.email,
    },
  });
}

/**
 * - userLogoutController
 * - POST/api/auth/logout
 */

async function userLogoutController(req, res) {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(400).json({
      message: "User Logged out Successfuly",
    });
  }
  res.cookie("token", "");

  await tokenBlackListModel.create({
    token: token,
  });

  res.status(200).json({
    message: "User Logged our successfuly",
  });
}

async function getMeController(req, res) {
  if (!req.user) {
    return res
      .status(401)
      .json({ message: "Unauthorized access, user not found" });
  }

  // systemUser is select:false in the schema, so it must be asked for explicitly
  const user = await userModel.findById(req.user._id).select("+systemUser");

  if (!user) {
    return res
      .status(401)
      .json({ message: "Unauthorized access, user not found" });
  }

  return res.status(200).json({
    user: {
      _id: user._id,
      username: user.username,
      email: user.email,
      isSystemUser: Boolean(user.systemUser),
    },
  });
}
module.exports = {
  userRegisterController,
  userLoginController,
  userLogoutController,
  getMeController,
};
