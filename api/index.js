require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Admin credentials from environment
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SESSION_SECRET = process.env.SESSION_SECRET || 'webtest-secret-key-2024';

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Session middleware
app.use(session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Auth middleware
const requireAuth = (req, res, next) => {
    if (req.session && req.session.isAdmin) {
        return next();
    }
    res.redirect('/admin/login');
};

// Simulated database
let products = [
    { id: 1, name: 'Kopi Arabika Premium', price: 85000, stock: 150, category: 'Minuman' },
    { id: 2, name: 'Rendang Padang Asli', price: 120000, stock: 75, category: 'Makanan' },
    { id: 3, name: 'Keripik Sanjai', price: 35000, stock: 200, category: 'Snack' },
    { id: 4, name: 'Sambal Lado Hijau', price: 45000, stock: 100, category: 'Bumbu' },
    { id: 5, name: 'Teh Talua', price: 25000, stock: 180, category: 'Minuman' }
];

let orders = [
    { id: 1, customer: 'Ahmad Rizki', product: 'Kopi Arabika Premium', qty: 2, total: 170000, status: 'Selesai', date: '2024-01-15' },
    { id: 2, customer: 'Siti Nurhaliza', product: 'Rendang Padang Asli', qty: 3, total: 360000, status: 'Proses', date: '2024-01-16' },
    { id: 3, customer: 'Budi Santoso', product: 'Keripik Sanjai', qty: 5, total: 175000, status: 'Pending', date: '2024-01-17' }
];

let visitors = 0;

// Routes - Landing Page
app.get('/', (req, res) => {
    visitors++;
    res.render('landing', { products, visitors });
});

// Routes - Admin Login
app.get('/admin/login', (req, res) => {
    if (req.session && req.session.isAdmin) {
        return res.redirect('/admin');
    }
    res.render('login', { error: null });
});

app.post('/admin/login', (req, res) => {
    const { username, password } = req.body;
    
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        req.session.isAdmin = true;
        req.session.username = username;
        res.redirect('/admin');
    } else {
        res.render('login', { error: 'Username atau password salah!' });
    }
});

app.get('/admin/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/admin/login');
});

// Routes - Admin Dashboard (Protected)
app.get('/admin', requireAuth, (req, res) => {
    const stats = {
        totalProducts: products.length,
        totalOrders: orders.length,
        totalRevenue: orders.reduce((sum, o) => sum + o.total, 0),
        visitors: visitors
    };
    res.render('admin', { products, orders, stats, username: req.session.username });
});

// API Endpoints untuk testing
app.get('/api/products', (req, res) => {
    res.json({ success: true, data: products });
});

app.get('/api/products/:id', (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (product) {
        res.json({ success: true, data: product });
    } else {
        res.status(404).json({ success: false, message: 'Product not found' });
    }
});

app.post('/api/products', (req, res) => {
    const newProduct = {
        id: products.length + 1,
        ...req.body
    };
    products.push(newProduct);
    res.status(201).json({ success: true, data: newProduct });
});

app.put('/api/products/:id', (req, res) => {
    const index = products.findIndex(p => p.id === parseInt(req.params.id));
    if (index !== -1) {
        products[index] = { ...products[index], ...req.body };
        res.json({ success: true, data: products[index] });
    } else {
        res.status(404).json({ success: false, message: 'Product not found' });
    }
});

app.delete('/api/products/:id', (req, res) => {
    const index = products.findIndex(p => p.id === parseInt(req.params.id));
    if (index !== -1) {
        products.splice(index, 1);
        res.json({ success: true, message: 'Product deleted' });
    } else {
        res.status(404).json({ success: false, message: 'Product not found' });
    }
});

app.get('/api/orders', (req, res) => {
    res.json({ success: true, data: orders });
});

app.post('/api/orders', (req, res) => {
    const newOrder = {
        id: orders.length + 1,
        date: new Date().toISOString().split('T')[0],
        ...req.body
    };
    orders.push(newOrder);
    res.status(201).json({ success: true, data: newOrder });
});

app.get('/api/stats', (req, res) => {
    res.json({
        success: true,
        data: {
            totalProducts: products.length,
            totalOrders: orders.length,
            totalRevenue: orders.reduce((sum, o) => sum + o.total, 0),
            visitors: visitors
        }
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Stress test endpoint - deliberately slow for testing
app.get('/api/slow', (req, res) => {
    const delay = parseInt(req.query.delay) || 1000;
    setTimeout(() => {
        res.json({ message: 'Slow response completed', delay: delay });
    }, Math.min(delay, 5000));
});

// Heavy computation endpoint for load testing
app.get('/api/compute', (req, res) => {
    const iterations = parseInt(req.query.n) || 1000;
    let result = 0;
    for (let i = 0; i < Math.min(iterations, 100000); i++) {
        result += Math.sqrt(i) * Math.random();
    }
    res.json({ result: result, iterations: iterations });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Admin Dashboard: http://localhost:${PORT}/admin`);
});

module.exports = app;
