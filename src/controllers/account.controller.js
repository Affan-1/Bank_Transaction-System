const accountModel = require("../models/account.model");
const userModel = require("../models/user.model");
const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const mongoose = require("mongoose");

async function giveWelcomeBonus(newAccount) {
  const bonus = Number(process.env.WELCOME_BONUS || 10000);
  const systemEmail = process.env.SYSTEM_USER_EMAIL;

  if (!bonus || !systemEmail) return;

  const systemUser = await userModel.findOne({ email: systemEmail });
  if (!systemUser) return;

  // The system user's own account does not get a bonus
  if (newAccount.user.equals(systemUser._id)) return;

  const systemAccount = await accountModel.findOne({ user: systemUser._id });
  if (!systemAccount) return;

  const systemBalance = await systemAccount.getBalance();
  if (systemBalance < bonus) return;

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const [tx] = await transactionModel.create(
      [
        {
          fromAccount: systemAccount._id,
          toAccount: newAccount._id,
          amount: bonus,
          idempotencyKey: `welcome-${newAccount._id}`,
          status: "PENDING",
        },
      ],
      { session },
    );

    await ledgerModel.create(
      [{ account: systemAccount._id, amount: bonus, transaction: tx._id, type: "DEBIT" }],
      { session },
    );

    await ledgerModel.create(
      [{ account: newAccount._id, amount: bonus, transaction: tx._id, type: "CREDIT" }],
      { session },
    );

    tx.status = "COMPLETED";
    await tx.save({ session });

    await session.commitTransaction();
  } catch (err) {
    await session.abortTransaction();
    console.log("Welcome bonus error:", err.message);
  } finally {
    session.endSession();
  }
}

async function createAccountController(req, res) {
  const user = req.user;

  // Only the user's FIRST account gets the bonus (prevents farming by making many accounts)
  const isFirstAccount =
    (await accountModel.countDocuments({ user: user._id })) === 0;

  const account = await accountModel.create({
    user: user._id,
  });

  if (isFirstAccount) {
    await giveWelcomeBonus(account);
  }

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
