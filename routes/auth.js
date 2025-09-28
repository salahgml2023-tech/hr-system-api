const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const nodemailer = require('nodemailer');
const router = express.Router();

function randomCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// تسجيل مستخدم جديد
router.post('/register', async (req, res) => {
  const { email, name, mobile, password, role } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  const code = randomCode();
  try {
    const userRes = await pool.query('INSERT INTO users (email, name, mobile, password_hash, role, email_verified) VALUES ($1,$2,$3,$4,$5,false) RETURNING *',
      [email, name, mobile, hashed, role]
    );
    // send verification code
    // اضبط البيانات حسب إيميلك
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
    });
    await transporter.sendMail({
      from: process.env.MAIL_USER,
      to: email,
      subject: 'Verify Your Email',
      text: `Your code is: ${code}`
    });
    // store the code in temp session, أو أضف عمود "verification_code" في users
    await pool.query('UPDATE users SET verification_code=$1 WHERE id=$2', [code, userRes.rows[0].id]);
    res.json({ message: 'Registered. Check your email for verification code.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// توثيق الايميل
router.post('/verify', async (req, res) => {
  const { email, code } = req.body;
  const userRes = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
  if (!userRes.rowCount) return res.status(400).json({ error: 'User not found' });
  if (userRes.rows[0].verification_code !== code)
    return res.status(400).json({ error: 'Wrong code' });

  await pool.query('UPDATE users SET email_verified=true WHERE email=$1', [email]);
  res.json({ message: 'Verified!' });
});

// تسجيل الدخول
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const userRes = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
  if (!userRes.rowCount) return res.status(400).json({ error: 'User not found' });
  const user = userRes.rows[0];
  if (!user.email_verified) return res.status(403).json({ error: 'Email not verified' });
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(400).json({ error: 'Wrong credentials' });
  const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET);
  res.json({ token });
});

module.exports = router;
