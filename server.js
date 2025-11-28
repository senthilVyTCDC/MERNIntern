require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json()); // important

// --- mount routes (make sure files exist)
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// simple root route
app.get('/', (req, res) => res.send('Backend is running!'));

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { /* no deprecated options */ });
    console.log('MongoDB Connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('DB connection error:', err);
    process.exit(1);
  }
}

start();

// optional: print mounted routes to help debug 404
setTimeout(() => {
  try {
    const routes = app._router.stack
      .filter(r => r.route && r.route.path)
      .map(r => `${Object.keys(r.route.methods).join(',').toUpperCase()} ${r.route.path}`);
    console.log('Registered routes:\n' + routes.join('\n'));
  } catch (e) {}
}, 1000);
