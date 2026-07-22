const express = require('express');
const authRoutes = require('./auth.routes');
const gameRoutes = require('./game.routes');
const myGamesRoutes = require('./myGames.routes');
const joinRequestRoutes = require('./joinRequest.routes');
const profileRoutes = require('./profile.routes');
const locationRoutes = require('./location.routes');
const courseRoutes = require('./course.routes');
const chatRoutes = require('./chat.routes');
const reviewRoutes = require('./review.routes');
const notificationRoutes = require('./notification.routes');
const contactRoutes = require('./contact.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/games', gameRoutes);
router.use('/my-games', myGamesRoutes);
router.use('/join-requests', joinRequestRoutes);
router.use('/profile', profileRoutes);
router.use('/location', locationRoutes);
router.use('/courses', courseRoutes);
router.use('/chat', chatRoutes);
router.use('/reviews', reviewRoutes);
router.use('/notifications', notificationRoutes);
router.use('/contact', contactRoutes);

module.exports = router;
