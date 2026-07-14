const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// ===== AUTH ROUTES =====

// Register User
app.post('/api/auth/register/user', async (req, res) => {
  try {
    const { name, phone, email, password, city, age, gender, skills } = req.body;
    
    const existing = await pool.query('SELECT * FROM users WHERE email = $1 OR phone = $2', [email, phone]);
    if (existing.rows.length > 0) return res.status(400).json({ message: 'User already exists' });
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    const result = await pool.query(
      `INSERT INTO users (name, phone, email, password, city, age, gender, skills) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, name, email`,
      [name, phone, email, hashedPassword, city, age, gender, skills]
    );
    
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '30d' });
    
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: 'user' } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Register Client
app.post('/api/auth/register/client', async (req, res) => {
  try {
    const { companyName, phone, email, password, city } = req.body;
    
    const existing = await pool.query('SELECT * FROM clients WHERE email = $1 OR phone = $2', [email, phone]);
    if (existing.rows.length > 0) return res.status(400).json({ message: 'Client already exists' });
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    const result = await pool.query(
      `INSERT INTO clients (company_name, phone, email, password, city) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id, company_name, email`,
      [companyName, phone, email, hashedPassword, city]
    );
    
    const client = result.rows[0];
    const token = jwt.sign({ id: client.id, role: 'client' }, process.env.JWT_SECRET, { expiresIn: '30d' });
    
    res.json({ token, user: { id: client.id, name: client.company_name, email: client.email, role: 'client' } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    
    if (role === 'admin') {
      if (email === 'admin@gigstar.com' && password === 'admin123') {
        const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '30d' });
        return res.json({ token, user: { id: 1, name: 'Admin', email, role: 'admin' } });
      }
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    
    let result;
    if (role === 'user') {
      result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    } else {
      result = await pool.query('SELECT * FROM clients WHERE email = $1', [email]);
    }
    
    if (result.rows.length === 0) return res.status(400).json({ message: 'Invalid credentials' });
    
    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    
    const token = jwt.sign({ id: user.id, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
    const name = user.name || user.company_name;
    
    res.json({ token, user: { id: user.id, name, email, role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Users
app.get('/api/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, phone, email, city, skills, rating FROM users ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Events
app.get('/api/events', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM events ORDER BY start_date DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create Event
app.post('/api/events', async (req, res) => {
  try {
    const { title, clientId, location, startDate, endDate, timing, vacancy, salaryPerDay, description } = req.body;
    const result = await pool.query(
      `INSERT INTO events (title, client_id, location, start_date, end_date, timing, vacancy, salary_per_day, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [title, clientId, location, startDate, endDate, timing, vacancy, salaryPerDay, description]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'GigStar API is running 🚀' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`GigStar server running on port ${PORT}`));