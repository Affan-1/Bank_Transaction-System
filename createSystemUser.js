require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");
const userModel = require("./src/models/user.model");
const accountModel = require("./src/models/account.model");

// Usage: node createSystemUser.js <username> <email> <password>
async function run() {
  const [username, email, password] = process.argv.slice(2);

  if (!username || !email || !password) {
    console.log("Usage: node createSystemUser.js <username> <email> <password>");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const existing = await userModel.findOne({ email });
  if (existing) {
    console.log("A user with this email already exists");
    process.exit(1);
  }

  // systemUser is immutable, so it can only be set at creation time
  const user = await userModel.create({ username, email, password, systemUser: true });
  const account = await accountModel.create({ user: user._id });

  console.log("System user created:", user.email);
  console.log("System account id:", account._id.toString());
  process.exit(0);
}

run().catch((err) => {
  console.log("Error:", err.message);
  process.exit(1);
});