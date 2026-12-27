const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const userModel = require("../models/user.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service");
const mongoose = require("mongoose");

async function createTransaction(req, res) {
  /**
   * - Validate request
   */

  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "fromAccount, toAccount, amount and idempotency key is required",
    });
  }

  // Fix 3a: amount must be a real positive number (no negative, zero, NaN or text)
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({
      message: "Amount must be a number greater than 0",
    });
  }

  // Invalid ObjectIds would otherwise crash findOne with a CastError (500)
  if (
    !mongoose.isValidObjectId(fromAccount) ||
    !mongoose.isValidObjectId(toAccount)
  ) {
    return res.status(400).json({
      message: "Imvalid fromAccount and toAccount",
    });
  }

  // Fix 3b: cannot send money to the same account
  if (String(fromAccount) === String(toAccount)) {
    return res.status(400).json({
      message: "fromAccount and toAccount cannot be the same",
    });
  }

  const fromUserAccount = await accountModel.findOne({
    _id: fromAccount,
  });

  const toUserAccount = await accountModel.findOne({
    _id: toAccount,
  });

  if (!fromUserAccount || !toUserAccount) {
    return res.status(400).json({
      message: "Imvalid fromAccount and toAccount",
    });
  }

  // Fix 2 (security): the sender account must belong to the logged-in user
  if (!fromUserAccount.user.equals(req.user._id)) {
    return res.status(403).json({
      message: "Forbidden access, fromAccount does not belong to you",
    });
  }

  /**
   * - Validate Idempotency Key
   */

  const isTransactionAlreadyExist = await transactionModel.findOne({
    idempotencyKey: idempotencyKey,
  });

  if (isTransactionAlreadyExist) {
    if (isTransactionAlreadyExist.status === "COMPLETED") {
      return res.status(200).json({
        message: "Trasaction already proceed",
        transaction: isTransactionAlreadyExist,
      });
    }

    if (isTransactionAlreadyExist.status === "PENDING") {
      return res.status(200).json({
        message: "Transaction is still processing",
      });
    }

    if (isTransactionAlreadyExist.status === "FAILED") {
      return res.status(500).json({
        message: "Transaction Processing Failed, please retry",
      });
    }

    if (isTransactionAlreadyExist.status === "REVERSED") {
      return res.status(500).json({
        message: "Transaction is reversed, pleae retry",
      });
    }
  }

  /**
   * - Check Account Status
   */

  if (
    fromUserAccount.status !== "ACTIVE" ||
    toUserAccount.status !== "ACTIVE"
  ) {
    return res.status(400).json({
      message:
        "Both fromAccount and toAccount must be active to process and transaction",
    });
  }

  /**
   * Derive Sender balance from ledger
   */

  const balance = await fromUserAccount.getBalance();

  if (balance < numericAmount) {
    return res.status(400).json({
      message: `Insufficient Balance. Current Balance is ${balance}. Requested amount is ${numericAmount}`,
    });
  }

  /**
   * - Create Transaction (Pending), debit and credit in ONE database transaction
   */

  // Fix 1: documents are passed as ARRAYS when options like { session } are used,
  // and everything is wrapped in try / catch / finally so a failure rolls back cleanly.
  const session = await mongoose.startSession();
  let transaction;

  try {
    session.startTransaction();

    [transaction] = await transactionModel.create(
      [
        {
          fromAccount,
          toAccount,
          amount: numericAmount,
          idempotencyKey,
          status: "PENDING",
        },
      ],
      { session },
    );

    await ledgerModel.create(
      [
        {
          account: fromAccount,
          amount: numericAmount,
          transaction: transaction._id,
          type: "DEBIT",
        },
      ],
      { session },
    );

    // (To test the PENDING state, you may temporarily add a delay here:
    //  await new Promise((resolve) => setTimeout(resolve, 1000));
    //  Remove it before production.)

    await ledgerModel.create(
      [
        {
          account: toAccount,
          amount: numericAmount,
          transaction: transaction._id,
          type: "CREDIT",
        },
      ],
      { session },
    );

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
  } catch (err) {
    await session.abortTransaction();
    console.log("Transaction error:", err.message);

    // Two identical requests arrived at the same moment (unique idempotencyKey)
    if (err.code === 11000) {
      return res.status(409).json({
        message: "Duplicate idempotency key, please retry",
      });
    }

    return res.status(500).json({
      message: "Transaction failed, please try again",
    });
  } finally {
    session.endSession();
  }

  /**
   * - Send Email Notification (never fail a completed transaction because of email)
   */

  try {
    // Fix 4: the user field is "username", not "name"
    await emailService.sendTransactionEmail(
      req.user.email,
      req.user.username,
      numericAmount,
      toAccount,
    );
  } catch (err) {
    console.log("Email error:", err.message);
  }

  return res.status(200).json({
    message: "Transaction Completed Successfuly",
    transaction: transaction,
  });
}

async function createInitialFundsTransaction(req, res) {
  const { toAccount, amount, idempotencyKey } = req.body;

  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "toAccount, amount and idempotencykey are required",
    });
  }

  const toUserAccount = await accountModel.findOne({
    _id: toAccount,
  });

  if (!toUserAccount) {
    return res.status(400).json({
      message: "Invalid toAccount",
    });
  }

  const fromUserAccount = await accountModel.findOne({
    user: req.user._id,
  });

  if (!fromUserAccount) {
    return res.status(400).json({
      message: "System user account not found",
    });
  }

  if (fromUserAccount._id.equals(toUserAccount._id)) {
    return res.status(400).json({
      message: "fromAccount and toAccount cannot be the same",
    });
  }

  const systemBalance = await fromUserAccount.getBalance();

  if (systemBalance < amount) {
    return res.status(400).json({
      message: "System account has insufficient funds",
    });
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const [transaction] = await transactionModel.create(
      [
        {
          fromAccount: fromUserAccount._id,
          toAccount,
          amount,
          idempotencyKey,
          status: "PENDING",
        },
      ],
      { session },
    );

    await ledgerModel.create(
      [
        {
          account: fromUserAccount._id,
          amount: amount,
          transaction: transaction._id,
          type: "DEBIT",
        },
      ],
      { session },
    );

    await ledgerModel.create(
      [
        {
          account: toAccount,
          amount: amount,
          transaction: transaction._id,
          type: "CREDIT",
        },
      ],
      { session },
    );

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();

    try {
      const receiver = await userModel.findById(toUserAccount.user);
      if (receiver) {
        await emailService.sendFundsReceivedEmail(
          receiver.email,
          receiver.username,
          amount,
        );
      }
    } catch (err) {
      console.log("Email error:", err.message);
    }

    return res.status(201).json({
      message: "Initial Funds transaction completed successfuly",
      transaction: transaction,
    });
  } catch (err) {
    await session.abortTransaction();
    console.log("Initial funds error:", err.message);
    return res.status(500).json({
      message: err.message,
    });
  } finally {
    session.endSession();
  }
}

async function getTransactionHistory(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const { accountId, status } = req.query;

  const validStatuses = ["PENDING", "COMPLETED", "FAILED", "REVERSED"];

  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({
      message: "Status can be either PENDING, COMPLETED, FAILED or REVERSED",
    });
  }

  const userAccounts = await accountModel
    .find({ user: req.user._id })
    .select("_id");
  const userAccountIds = userAccounts.map((acc) => String(acc._id));

  if (userAccountIds.length === 0) {
    return res
      .status(200)
      .json({ transactions: [], page, limit, totalPages: 0, total: 0 });
  }

  let accountFilterIds = userAccountIds;

  if (accountId) {
    if (!userAccountIds.includes(String(accountId))) {
      return res.status(403).json({
        message: "Forbidden access, account does not belong to you",
      });
    }
    accountFilterIds = [String(accountId)];
  }

  const query = {
    $or: [
      { fromAccount: { $in: accountFilterIds } },
      { toAccount: { $in: accountFilterIds } },
    ],
  };

  if (status) {
    query.status = status;
  }

  const [total, rows] = await Promise.all([
    transactionModel.countDocuments(query),
    transactionModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("fromAccount toAccount amount status idempotencyKey createdAt")
      .lean(),
  ]);

  const transactions = rows.map((tx) => {
    const fromIsMine = accountFilterIds.includes(String(tx.fromAccount));
    const toIsMine = accountFilterIds.includes(String(tx.toAccount));
    const direction = toIsMine && !fromIsMine ? "CREDIT" : "DEBIT";
    return { ...tx, direction };
  });

  return res.status(200).json({
    transactions,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    total,
  });
}

module.exports = {
  createTransaction,
  createInitialFundsTransaction,
  getTransactionHistory,
};
