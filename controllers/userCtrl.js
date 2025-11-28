const User = require('../models/User');
const bcrypt = require('bcryptjs');


// GET /api/users
exports.getAllUsers = async (req, res) => {
try {
const users = await User.find().select('-password');
res.json({ users });
} catch (err) {
console.error(err);
res.status(500).json({ message: 'Server error' });
}
};


// GET /api/users/:id
exports.getUserById = async (req, res) => {
try {
const user = await User.findById(req.params.id).select('-password');
if (!user) return res.status(404).json({ message: 'User not found' });
res.json({ user });
} catch (err) {
console.error(err);
res.status(500).json({ message: 'Server error' });
}
};


// PUT /api/users/:id
exports.updateUser = async (req, res) => {
try {
const updates = { ...req.body };
// If password is being updated, hash it
if (updates.password) {
const salt = await bcrypt.genSalt(10);
updates.password = await bcrypt.hash(updates.password, salt);
}


const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
if (!user) return res.status(404).json({ message: 'User not found' });
res.json({ user });
} catch (err) {
console.error(err);
res.status(500).json({ message: 'Server error' });
}
};


// DELETE /api/users/:id
exports.deleteUser = async (req, res) => {
try {
const user = await User.findByIdAndDelete(req.params.id);
if (!user) return res.status(404).json({ message: 'User not found' });
res.json({ message: 'User deleted' });
} catch (err) {
console.error(err);
res.status(500).json({ message: 'Server error' });
}
};