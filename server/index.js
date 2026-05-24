import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Resolve current directory path since we are in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATABASE_FILE = path.join(__dirname, 'students.json');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'school_student_portal_super_secure_jwt_secret_key_2026';

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], // Allow Vite frontend
  credentials: true
}));
app.use(express.json());

// Initialize JSON database file
function initDatabase() {
  try {
    if (!fs.existsSync(DATABASE_FILE)) {
      console.log('[Database] Creating fresh students.json storage');
      fs.writeFileSync(DATABASE_FILE, JSON.stringify([], null, 2));
    }
  } catch (error) {
    console.error('[Database] Failed to initialize database file:', error);
  }
}
initDatabase();

// Database Helper Methods
const db = {
  /**
   * Reads and parses all students from the JSON file.
   */
  async readStudents() {
    try {
      const data = await fs.promises.readFile(DATABASE_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('[Database] Error reading database:', error);
      return [];
    }
  },

  /**
   * Overwrites the JSON database file with the updated list of students.
   */
  async saveStudents(students) {
    try {
      await fs.promises.writeFile(DATABASE_FILE, JSON.stringify(students, null, 2), 'utf8');
    } catch (error) {
      console.error('[Database] Error saving database:', error);
      throw new Error('Database saving failed');
    }
  }
};

// Logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.path}`);
  next();
});

/**
 * JWT Authentication Middleware
 * Secures routes by validating Bearer token in the Authorization Header.
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extract token from "Bearer <token>"

  if (!token) {
    console.warn('[Auth Middleware] Access rejected: No token supplied.');
    return res.status(401).json({ message: 'Access denied. Security token required.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.warn('[Auth Middleware] Access rejected: Invalid or expired token.');
      return res.status(403).json({ message: 'Forbidden. Your token is invalid or expired.' });
    }
    req.user = user;
    next();
  });
}

/**
 * Route: POST /api/register
 * Registers a new student, hashes password with bcrypt, saves to database.
 */
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, contactNumber, gender, password } = req.body;

    // Server-side validation
    if (!name || !email || !contactNumber || !gender || !password) {
      return res.status(400).json({ message: 'All registration fields are mandatory.' });
    }

    const students = await db.readStudents();

    // Check email uniqueness
    const emailLower = email.toLowerCase().trim();
    const existingStudent = students.find(s => s.email.toLowerCase().trim() === emailLower);
    if (existingStudent) {
      return res.status(409).json({ message: 'A student with this mail address is already registered.' });
    }

    // Hash password securely with bcryptjs
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create student instance
    const newStudent = {
      id: `std_${Date.now()}`,
      name: name.trim(),
      email: emailLower,
      contactNumber: contactNumber.trim(),
      gender,
      password: hashedPassword,
      registeredAt: new Date().toISOString()
    };

    students.push(newStudent);
    await db.saveStudents(students);

    console.log(`[Registration] Successful registration: ${newStudent.name} (${newStudent.email})`);
    res.status(201).json({ message: 'Student registered successfully!', studentId: newStudent.id });
  } catch (error) {
    console.error('[Registration Error]', error);
    res.status(500).json({ message: 'An internal server error occurred during registration.' });
  }
});

/**
 * Route: POST /api/login
 * Validates student credentials, issues secure signed JWT token.
 */
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const students = await db.readStudents();
    const emailLower = email.toLowerCase().trim();
    
    // Search student by email
    const student = students.find(s => s.email.toLowerCase().trim() === emailLower);
    if (!student) {
      return res.status(401).json({ message: 'Invalid mail address or password.' });
    }

    // Compare passwords securely
    const isPasswordValid = await bcrypt.compare(password, student.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid mail address or password.' });
    }

    // Generate JWT Token with student details as claims
    const token = jwt.sign(
      {
        id: student.id,
        name: student.name,
        email: student.email,
        contactNumber: student.contactNumber,
        gender: student.gender
      },
      JWT_SECRET,
      { expiresIn: '1h' } // Token valid for 1 hour
    );

    console.log(`[Authentication] Student logged in: ${student.name} (${student.email})`);
    res.status(200).json({
      message: 'Authentication successful!',
      token
    });
  } catch (error) {
    console.error('[Login Error]', error);
    res.status(500).json({ message: 'An internal server error occurred during authentication.' });
  }
});

/**
 * Route: GET /api/student/profile
 * Protected Route: Verifies authorization token and returns authenticated student details.
 */
app.get('/api/student/profile', authenticateToken, async (req, res) => {
  try {
    const students = await db.readStudents();
    
    // Find student based on JWT verified payload email
    const student = students.find(s => s.id === req.user.id);
    
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found.' });
    }

    // Destructure to separate and exclude password hash from the response
    const { password, ...safeStudentData } = student;

    res.status(200).json({
      message: 'Profile retrieved successfully.',
      student: safeStudentData
    });
  } catch (error) {
    console.error('[Profile Fetch Error]', error);
    res.status(500).json({ message: 'An internal server error occurred while retrieving profile.' });
  }
});

// Root check endpoint
app.get('/', (req, res) => {
  res.send('School Students Portal Authentication Server is up and running!');
});

// Start Server
app.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`🚀 School Portal Express Server running on: http://localhost:${PORT}`);
  console.log(`📂 Database Storage File active at: ${DATABASE_FILE}`);
  console.log(`================================================================`);
});
