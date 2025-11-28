const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getAllUsers, getUserById, updateUser, deleteUser } = require('../controllers/userCtrl');


router.get('/', auth, getAllUsers); // GET /api/users
router.get('/:id', auth, getUserById); // GET /api/users/:id
router.put('/:id', auth, updateUser); // PUT /api/users/:id
router.delete('/:id', auth, deleteUser); // DELETE /api/users/:id


module.exports = router;