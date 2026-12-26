const express = require('express')
const authMiddleware = require('../middlewares/auth.middleware') 
const accountController = require('../controllers/account.controller')


const router = express.Router()


/**
 * - POST/api/account
 * - Create a new account
 * - Protected Route
 */
router.post('/', authMiddleware.authMiddleware, accountController.createAccountController)

/**
 * - GET/api/account
 * - Get all account of the Logged-in users
 * - Protected Route
 */


router.get('/', authMiddleware.authMiddleware, accountController.getUserAccountController)

/**
 * - GET/api/account/balance/:accountId
 */

router.get('/balance/:accountId',authMiddleware.authMiddleware, accountController.getAccountBalanceController)


router.get('/lookup/:accountId', authMiddleware.authMiddleware, accountController.lookupAccountController)


module.exports = router