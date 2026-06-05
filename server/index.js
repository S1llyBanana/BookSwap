const express = require('express');
const cors = require('cors');
const path = require('path');
const Listing = require('./models/Listing');
const Auth = require('./models/Auth');
const Review = require('./models/Review');
const Request = require('./models/Request');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// ─────────────────────────────────────────
// Middleware: проверка JWT токена
// ─────────────────────────────────────────
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  try {
    const token = authHeader.split(' ')[1];
    req.user = Auth.verifyToken(token);
    next();
  } catch {
    return res.status(401).json({ error: 'Токен недействителен или истёк' });
  }
}

// ═════════════════════════════════════════
// AUTH
// ═════════════════════════════════════════

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  try {
    const result = await Auth.register(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const result = await Auth.login(req.body);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/auth/me — получить текущего пользователя по токену
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const db = require('../db');
    const doc = await db.collection('users').doc(req.user.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Пользователь не найден' });
    const { password, ...user } = doc.data();
    res.json({ id: doc.id, ...user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ═════════════════════════════════════════
// LISTINGS
// ═════════════════════════════════════════

// GET /api/listings
app.get('/api/listings', async (req, res) => {
  try {
    const listings = await Listing.findAll(req.query);
    res.json({ listings, total: listings.length });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении объявлений' });
  }
});

// GET /api/listings/:id
app.get('/api/listings/:id', async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ error: 'Объявление не найдено' });
    res.json(listing);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении объявления' });
  }
});

// POST /api/listings — только для авторизованных
app.post('/api/listings', authMiddleware, async (req, res) => {
  try {
    const listing = await Listing.create({ ...req.body, user_id: req.user.id });
    res.status(201).json(listing);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PATCH /api/listings/:id/status — только для авторизованных
app.patch('/api/listings/:id/status', authMiddleware, async (req, res) => {
  try {
    const result = await Listing.updateStatus(req.params.id, req.body.status);
    if (!result) return res.status(404).json({ error: 'Объявление не найдено' });
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/users/:id/listings
app.get('/api/users/:id/listings', async (req, res) => {
  try {
    const listings = await Listing.findByUserId(req.params.id);
    res.json({ listings, total: listings.length });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении объявлений пользователя' });
  }
});

// ═════════════════════════════════════════
// CHATS
// ═════════════════════════════════════════

// POST /api/chats — создать или получить существующий чат
app.post('/api/chats', authMiddleware, async (req, res) => {
  try {
    const { listing_id, owner_id } = req.body;
    const chat = await Chat.findOrCreate({
      listing_id,
      owner_id,
      requester_id: req.user.id
    });
    res.status(201).json(chat);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/chats — все чаты текущего пользователя
app.get('/api/chats', authMiddleware, async (req, res) => {
  try {
    const chats = await Chat.findByUserId(req.user.id);
    res.json({ chats, total: chats.length });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении чатов' });
  }
});

// GET /api/chats/:id — один чат
app.get('/api/chats/:id', authMiddleware, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return res.status(404).json({ error: 'Чат не найден' });
    res.json(chat);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении чата' });
  }
});

// ═════════════════════════════════════════
// MESSAGES
// ═════════════════════════════════════════

// GET /api/chats/:id/messages
app.get('/api/chats/:id/messages', authMiddleware, async (req, res) => {
  try {
    const messages = await Message.findByChatId(req.params.id);
    res.json({ messages, total: messages.length });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении сообщений' });
  }
});

// POST /api/chats/:id/messages
app.post('/api/chats/:id/messages', authMiddleware, async (req, res) => {
  try {
    const message = await Message.create({
      chat_id: req.params.id,
      sender_id: req.user.id,
      text: req.body.text
    });
    res.status(201).json(message);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ═════════════════════════════════════════
// REVIEWS
// ═════════════════════════════════════════

// POST /api/reviews
app.post('/api/reviews', authMiddleware, async (req, res) => {
  try {
    const review = await Review.create({
      ...req.body,
      reviewer_id: req.user.id
    });
    res.status(201).json(review);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/users/:id/reviews
app.get('/api/users/:id/reviews', async (req, res) => {
  try {
    const reviews = await Review.findByTargetId(req.params.id);
    res.json({ reviews, total: reviews.length });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении отзывов' });
  }
});

// ═════════════════════════════════════════
// REQUESTS
// ═════════════════════════════════════════

// POST /api/requests — подать запрос на книгу
app.post('/api/requests', authMiddleware, async (req, res) => {
  try {
    const { listing_id, owner_id, listing_title } = req.body;
    const request = await Request.create({
      listing_id,
      owner_id,
      listing_title,
      requester_id:   req.user.id,
      requester_name: req.user.name,
    });
    const status = request._already_exists ? 200 : 201;
    res.status(status).json(request);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/requests/incoming — входящие запросы (для владельца)
app.get('/api/requests/incoming', authMiddleware, async (req, res) => {
  try {
    const requests = await Request.findIncoming(req.user.id);
    res.json({ requests, total: requests.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/requests/my — мои запросы (которые я подавал)
app.get('/api/requests/my', authMiddleware, async (req, res) => {
  try {
    const requests = await Request.findByRequester(req.user.id);
    res.json({ requests, total: requests.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/requests/:id — принять или отклонить
app.patch('/api/requests/:id', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const request = await Request.updateStatus(req.params.id, status, req.user.id);
    res.json(request);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ─────────────────────────────────────────
// Все остальные маршруты — отдаём index.html
// ─────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ BookSwap сервер запущен на http://localhost:${PORT}`);
});