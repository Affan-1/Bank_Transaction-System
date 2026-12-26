const mongoose = require("mongoose");

const ledgerSchema = new mongoose.Schema({
  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "account",
    required: [true, "Ledger must be assocuated with an account"],
    index: true,
    immutable: true,
  },

  amount: {
    type: Number,
    required: [true, "Amount is requried for creating a ledger entry"],
    immutable: true,
  },

  transaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "transaction",
    required: [true, "Ledger must be associated with an transaction"],
    index: true,
    immutable: true,
  },
  type: {
    type: String,
    enum: {
      values: ["CREDIT", "DEBIT"],
      message: "Type can be either CREDIT or DEBIT",
    },
    required: [true, "Ledger type is required"],
    immutable: true,
  },
});

function preventLedgerModifications() {
  throw new Error(
    "Ledger entries are immutable and cannot be deleted or modified",
  );
}

ledgerSchema.pre("findOneAndUpdate", preventLedgerModifications);
ledgerSchema.pre("updateOne", preventLedgerModifications);
ledgerSchema.pre("deleteOne", preventLedgerModifications);
ledgerSchema.pre("remove", preventLedgerModifications);
ledgerSchema.pre("deleteMany", preventLedgerModifications);
ledgerSchema.pre("updateMany", preventLedgerModifications);
ledgerSchema.pre("findOneDelete", preventLedgerModifications);
ledgerSchema.pre("findOneReplace", preventLedgerModifications);


const ledgerModel = mongoose.model("ledger", ledgerSchema);

module.exports = ledgerModel;
