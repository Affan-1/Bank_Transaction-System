const accountModel = require("../models/account.model");
const mongoose = require("mongoose");

async function createAccountController(req, res) {
  const user = req.user;

  const account = await accountModel.create({
    user: user._id,
  });

  res.status(201).json({
    account,
  });
}

async function getUserAccountController(req, res) {
  const accounts = await accountModel.find({
    user: req.user._id,
  });

  res.status(200).json({
    accounts,
  });
}

async function getAccountBalanceController(req, res) {
  const { accountId } = req.params;

  const account = await accountModel.findOne({
    _id: accountId,
    user: req.user._id,
  });

  if (!account) {
    return res.status(404).json({
      message: "Account not found",
    });
  }

  const balance = await account.getBalance();

  res.status(200).json({
    accountId: account._id,
    balance: balance,
  });
}
function maskName(name = "") {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (word.length <= 2) return word[0] + "*";
      return word.slice(0, 2) + "*".repeat(Math.min(word.length - 2, 4));
    })
    .join(" ");
}

async function lookupAccountController(req, res) {
  const { accountId } = req.params;

  if (!mongoose.isValidObjectId(accountId)) {
    return res.status(404).json({ message: "Account not found" });
  }

  const account = await accountModel
    .findById(accountId)
    .populate("user", "username");

  if (!account || !account.user) {
    return res.status(404).json({ message: "Account not found" });
  }

  return res.status(200).json({
    accountId: account._id,
    ownerName: maskName(account.user.username),
    currency: account.currency,
    status: account.status,
  });
}

module.exports = {
  createAccountController,
  getUserAccountController,
  getAccountBalanceController,
  lookupAccountController,
};
