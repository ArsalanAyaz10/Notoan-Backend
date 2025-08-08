const express = require('express');
const router = express.Router();
const { registerUser, verifyOTP, loginUser } = require('../controllers/authController');

router.post('/register', registerUser);
router.post('/verify', verifyOTP);
router.post('/login', loginUser);

module.exports = router;
