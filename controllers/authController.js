const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

// 📌 Email setup
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// 📌 REGISTER
exports.registerUser = async (req, res) => {
    const { username, email, password } = req.body;

    try {
        console.log("📩 Step 1: Checking if user exists");
        let user = await User.findOne({ $or: [{ email }, { username }] });

        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

        console.log("🔑 Step 2: Hashing password");
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        console.log("📲 Step 3: Generating OTP");
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        console.log("💾 Step 4: Saving user to DB");
        user = new User({ username, email, password: hashedPassword, otp });
        await user.save();

        console.log("📧 Step 5: Sending email");
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Your OTP Code',
            text: `Your OTP code is ${otp}`
        });

        console.log("✅ Step 6: Done");
        res.status(201).json({ message: 'User registered. OTP sent to email.' });

    } catch (err) {
        console.error("❌ Error in registerUser:", err);
        res.status(500).json({ message: 'Server error' });
    }
};

// 📌 VERIFY OTP
exports.verifyOTP = async (req, res) => {
    const { email, otp } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'User not found' });

        if (user.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

        user.isVerified = true;
        user.otp = undefined; // remove OTP
        await user.save();

        res.json({ message: 'Account verified successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// 📌 LOGIN
exports.loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'User not found' });

        if (!user.isVerified) return res.status(400).json({ message: 'Please verify your account first' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

        res.json({ token, message: 'Login successful' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
