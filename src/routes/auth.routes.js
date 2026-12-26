const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// POST /api/auth/register
router.post('/register', authController.userRegisterController);

// POST /api/auth/login
router.post('/login', authController.userLoginController)

/**
 * - POST/api/auth/logout
 */

router.post('/logout', authController.userLogoutController)

router.get('/me', authMiddleware, authController.getMeController)

module.exports = router;