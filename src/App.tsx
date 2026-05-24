import { useState, useEffect } from 'react';
import './App.css';
import { authService, type Student } from './utils/auth';

type View = 'login' | 'register' | 'dashboard';

function App() {
  const [currentView, setCurrentView] = useState<View>('login');
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    contactNumber: '',
    gender: 'Male',
    password: '',
    confirmPassword: ''
  });

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  });

  const API_BASE_URL = 'http://localhost:5000/api';

  useEffect(() => {
    if (authService.isAuthenticated()) {
      setStudent(authService.getCurrentStudent());
      setCurrentView('dashboard');
      fetchStudentProfile();
    }
  }, []);

  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => setAlert(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [alert]);

  const fetchStudentProfile = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/student/profile`, {
        method: 'GET',
        headers: authService.getAuthHeaders() as HeadersInit
      });
      if (response.ok) {
        const data = await response.json();
        if (data.student) setStudent(data.student);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleRegisterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setRegisterForm(prev => ({ ...prev, [name]: value }));
  };

  const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLoginForm(prev => ({ ...prev, [name]: value }));
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    const { name, email, contactNumber, gender, password, confirmPassword } = registerForm;

    if (!name || !email || !contactNumber || !password) {
      setAlert({ type: 'error', message: 'All fields are mandatory.' });
      return;
    }
    if (password !== confirmPassword) {
      setAlert({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, contactNumber, gender, password })
      });
      const data = await response.json();

      if (response.ok) {
        setAlert({ type: 'success', message: 'Registration successful!' });
        setRegisterForm({ name: '', email: '', contactNumber: '', gender: 'Male', password: '', confirmPassword: '' });
        setTimeout(() => setCurrentView('login'), 2000);
      } else {
        setAlert({ type: 'error', message: data.message || 'Registration failed.' });
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Server connection failed.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      const data = await response.json();

      if (response.ok && data.token) {
        authService.setToken(data.token);
        setStudent(authService.getCurrentStudent());
        setLoginForm({ email: '', password: '' });
        setCurrentView('dashboard');
        fetchStudentProfile();
      } else {
        setAlert({ type: 'error', message: data.message || 'Invalid credentials.' });
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Server connection failed.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    authService.clearToken();
    setStudent(null);
    setCurrentView('login');
  };

  return (
    <div className="app-container">
      {alert && (
        <div className={`alert-banner ${alert.type}`}>
          {alert.message}
        </div>
      )}

      {currentView === 'login' && (
        <div>
          <h1>Student Login</h1>
          <p className="card-subtitle">Please login to continue</p>
          <form onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" name="email" value={loginForm.email} onChange={handleLoginChange} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" value={loginForm.password} onChange={handleLoginChange} required />
            </div>
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          <p className="footer-text">
            Don't have an account? <a href="#" onClick={(e) => { e.preventDefault(); setCurrentView('register'); }}>Register Here</a>
          </p>
        </div>
      )}

      {currentView === 'register' && (
        <div>
          <h1>Registration</h1>
          <p className="card-subtitle">Register a new student account</p>
          <form onSubmit={handleRegisterSubmit}>
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" name="name" value={registerForm.name} onChange={handleRegisterChange} required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" name="email" value={registerForm.email} onChange={handleRegisterChange} required />
            </div>
            <div className="form-group">
              <label>Contact Number</label>
              <input type="tel" name="contactNumber" value={registerForm.contactNumber} onChange={handleRegisterChange} required />
            </div>
            <div className="form-group">
              <label>Gender</label>
              <div className="gender-group">
                <label>
                  <input type="radio" name="gender" value="Male" checked={registerForm.gender === 'Male'} onChange={handleRegisterChange} /> Male
                </label>
                <label>
                  <input type="radio" name="gender" value="Female" checked={registerForm.gender === 'Female'} onChange={handleRegisterChange} /> Female
                </label>
              </div>
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" value={registerForm.password} onChange={handleRegisterChange} required />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input type="password" name="confirmPassword" value={registerForm.confirmPassword} onChange={handleRegisterChange} required />
            </div>
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Registering...' : 'Register'}
            </button>
          </form>
          <p className="footer-text">
            Already have an account? <a href="#" onClick={(e) => { e.preventDefault(); setCurrentView('login'); }}>Login Here</a>
          </p>
        </div>
      )}

      {currentView === 'dashboard' && student && (
        <div>
          <h1>Dashboard</h1>
          <p className="card-subtitle">Welcome, {student.name}</p>
          <div className="dashboard-grid">
            <div className="info-item">
              <span className="info-label">Name: </span>
              <span className="info-value">{student.name}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Email: </span>
              <span className="info-value">{student.email}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Contact: </span>
              <span className="info-value">{student.contactNumber}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Gender: </span>
              <span className="info-value">{student.gender}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      )}
    </div>
  );
}

export default App;
