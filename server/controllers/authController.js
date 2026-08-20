const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/auth');
const prisma = require('../lib/prisma');
const validateRegistration = (body = {}) => {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) errors.email = 'A valid email is required';
  if (name.length < 2 || name.length > 80) errors.name = 'Name must be between 2 and 80 characters';
  if (password.length < 8 || password.length > 128 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) errors.password = 'Password must be 8-128 characters and include an uppercase letter and number';
  return { valid: Object.keys(errors).length === 0, data: { email, name, password }, errors };
};
const register = async (req, res) => { const parsed = validateRegistration(req.body); if (!parsed.valid) return res.status(400).json({ error: 'Invalid registration details', details: parsed.errors }); try { const hashedPassword = await bcrypt.hash(parsed.data.password, 12); const user = await prisma.user.create({ data: { email: parsed.data.email, name: parsed.data.name, password_hash: hashedPassword, role: 'user' }, select: { id: true, email: true, role: true } }); res.status(201).json({ token: jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' }) }); } catch (error) { res.status(error.code === 'P2002' ? 409 : 500).json({ error: error.code === 'P2002' ? 'An account with that email already exists' : 'User registration failed' }); } };
const login = async (req, res) => { const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''; const password = typeof req.body?.password === 'string' ? req.body.password : ''; if (!email || !password) return res.status(400).json({ error: 'Email and password are required' }); console.log('Login attempt for:', email); try { const user = await prisma.user.findUnique({ where: { email } }); const valid = user ? await bcrypt.compare(password, user.password_hash) : false; if (!valid) return res.status(401).json({ error: 'Invalid email or password' }); res.json({ token: jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' }) }); } catch { res.status(500).json({ error: 'Login failed' }); } };
const me = async (req, res) => { try { const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, email: true, name: true, role: true, createdAt: true } }); if (!user) return res.status(404).json({ error: 'User not found' }); res.json({ user }); } catch { res.status(500).json({ error: 'Failed to retrieve profile' }); } };
module.exports = { register, login, me, validateRegistration };
