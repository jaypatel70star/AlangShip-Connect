const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'alangship_connect_super_secret_key_2026', {
    expiresIn: '7d',
  });

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  companyName: user.companyName,
  phone: user.phone,
  location: user.location,
  plotNumber: user.plotNumber,
  licenseNumber: user.licenseNumber,
  isVerified: user.isVerified,
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, companyName, phone, location, plotNumber, licenseNumber } =
      req.body;

    if (!name || !email || !password || !companyName) {
      return res.status(400).json({ message: 'Name, email, password, and company name are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const allowedRoles = ['owner', 'buyer', 'broker'];
    const safeRole = allowedRoles.includes(role) ? role : 'buyer';

    const user = await User.create({
      name,
      email,
      password,
      role: safeRole,
      companyName,
      phone: phone || '+91 278 244 0000',
      location: location || 'Alang-Sosiya, Bhavnagar, Gujarat',
      plotNumber: plotNumber || '',
      licenseNumber: licenseNumber || '',
    });

    res.status(201).json({
      user: formatUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      user: formatUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: formatUser(req.user) });
});

// GET /api/auth/brokers (list verified brokers for owner assignment)
router.get('/brokers', async (_req, res) => {
  try {
    const brokers = await User.find({ role: 'broker' }).select('name companyName email location licenseNumber');
    res.json(brokers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load brokers' });
  }
});

module.exports = router;
