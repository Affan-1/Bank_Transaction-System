require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");
const userModel = require("./src/models/user.model");
const accountModel = require("./src/models/account.model");
const transactionModel = require("./src/models/transaction.model");
const ledgerModel = require("./src/models/ledger.model");

/**
 * One-time script: adds an opening balance (treasury) to the system user's account.
 *
 * Usage (run from the project root, next to server.js):
 *   node seedSystemFunds.js <system-user-email> [amount]
 *
 * Example:
 *   node seedSystemFunds.js farooq@example.com
 *   node seedSystemFunds.js farooq@example.com 500000000
 */
async function run() {
  const email = process.argv[2];
  const amount = Number(process.argv[3] || 1000000000);

  if (!email) {
    console.log("Usage: node seedSystemFunds.js <system-user-email> [amount]");
    process.exit(1);
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    console.log("Amount must be a number greater than 0");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to DB:", mongoose.connection.name);

  const user = await userModel.findOne({ email }).select("+systemUser");

  if (!user || !user.systemUser) {
    console.log("System user not found for this email");
    process.exit(1);
  }

  const account = await accountModel.findOne({ user: user._id });

  if (!account) {
    console.log("System user has no account. Create one from the Dashboard first.");
    process.exit(1);
  }

  const key = `genesis-${account._id}`;
  const already = await transactionModel.findOne({ idempotencyKey: key });

  if (already) {
    console.log("Opening balance was already added. Nothing to do.");
    process.exit(0);
  }

  const tx = await transactionModel.create({
    fromAccount: account._id,
    toAccount: account._id,
    amount,
    idempotencyKey: key,
    status: "COMPLETED",
  });

  await ledgerModel.create({
    account: account._id,
    amount,
    transaction: tx._id,
    type: "CREDIT",
  });

  const balance = await account.getBalance();
  console.log("Opening balance added:", amount);
  console.log("System account balance now:", balance);
  process.exit(0);
}

run().catch((err) => {
  console.log("Error:", err.message);
  process.exit(1);
});