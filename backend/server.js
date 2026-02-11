const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Serve Frontend Files
app.use(express.static(path.join(__dirname, '../frontend')));

// Database Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sms_db'
});

db.connect(err => {
    if (err) console.error('DB Connection Error:', err);
    else console.log('Connected to MySQL DB');
});

// --- NEW COURSE ROUTES ---

// 1. Get All Courses (For Signup & Admin)
app.get('/api/courses', (req, res) => {
    db.query('SELECT * FROM courses', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// 2. Add Course (Admin Only)
app.post('/api/courses', (req, res) => {
    const { courseName } = req.body;
    db.query('INSERT INTO courses (course_name) VALUES (?)', [courseName], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Course added', id: result.insertId });
    });
});

// 3. Delete Course (Admin Only)
app.delete('/api/courses/:id', (req, res) => {
    const id = req.params.id;
    db.query('DELETE FROM courses WHERE id = ?', [id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Course deleted' });
    });
});


// --- EXISTING ROUTES (Unchanged) ---

app.post('/api/signup', (req, res) => {
    const { name, email, course, password } = req.body;
    const sql = 'INSERT INTO students (name, email, course, password) VALUES (?, ?, ?, ?)';
    db.query(sql, [name, email, course, password], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'User registered', studentId: result.insertId });
    });
});

app.post('/api/marks', (req, res) => {
    const { studentId, marks } = req.body;
    const sql = 'INSERT INTO marks (student_id, sem1, sem2, sem3, sem4, sem5) VALUES (?, ?, ?, ?, ?, ?)';
    db.query(sql, [studentId, ...marks], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Marks saved' });
    });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (email === 'Admin' && password === 'admin123') return res.json({ role: 'admin' });

    const sql = 'SELECT * FROM students WHERE email = ? AND password = ?';
    db.query(sql, [email, password], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) res.json({ role: 'student', student: results[0] });
        else res.status(401).json({ message: 'Invalid credentials' });
    });
});

app.get('/api/student/:id', (req, res) => {
    const studentId = req.params.id;
    const marksSql = 'SELECT * FROM marks WHERE student_id = ?';
    const avgSql = 'SELECT AVG((sem1+sem2+sem3+sem4+sem5)/5) as overall_avg FROM marks';

    db.query(marksSql, [studentId], (err, marksResult) => {
        if (err) return res.status(500).json({ error: err.message });
        db.query(avgSql, (err, avgResult) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ marks: marksResult[0], classAverage: avgResult[0].overall_avg || 0 });
        });
    });
});

app.get('/api/admin/students', (req, res) => {
    const sql = `SELECT s.id, s.name, s.course, m.sem1, m.sem2, m.sem3, m.sem4, m.sem5 FROM students s LEFT JOIN marks m ON s.id = m.student_id`;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.delete('/api/admin/student/:id', (req, res) => {
    const id = req.params.id;
    const sql = 'DELETE FROM students WHERE id = ?';
    db.query(sql, [id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Student deleted' });
    });
});

// Serve index.html for root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(3000, () => {
    console.log('Server running at http://localhost:3000');
});