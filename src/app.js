const express = require("express");
const cookieParser = require("cookie-parser");

/**
 * - Routes
 */
const authRoutes = require("./routes/auth.routes");
const accountRoutes = require('./routes/account.routes')
const { authMiddleware } = require("./middlewares/auth.middleware");
const transactionRoutes = require('./routes/transaction.routes')

const app = express();

app.use(express.json());
app.use(cookieParser());


/**
 * - Use Routes
 */

app.get('/', (req,res)=>{
  res.send("Ledger Service is up and running")
})

app.use("/api/auth", authRoutes);
app.use('/api/account', accountRoutes)
app.use('/api/transactions', transactionRoutes)


app.get("/profile", authMiddleware, (req, res) => {
  res.json({
    message: "Authentication successful",
    user: req.user
  });
});

module.exports = app;
