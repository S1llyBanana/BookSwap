const db = require('../db');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const COLLECTION = 'users';
const JWT_SECRET = process.env.JWT_SECRET || 'bookswap_secret_key';

class Auth {
  // Регистрация
  static async register({ name, email, password, university }) {
    if (!name || !email || !password) {
      throw new Error('name, email и password обязательны');
    }

    // Проверяем что email не занят
    const existing = await Auth.findByEmail(email);
    if (existing) throw new Error('Пользователь с таким email уже существует');

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email,
      password: hashedPassword,
      university: university || null,
      rating: 0,
      created_at: new Date().toISOString()
    };

    const docRef = await db.collection(COLLECTION).add(userData);
    const user = { id: docRef.id, ...userData };

    const token = Auth.generateToken(user);
    return { token, user: Auth.sanitize(user) };
  }

  // Вход
  static async login({ email, password }) {
    if (!email || !password) {
      throw new Error('email и password обязательны');
    }

    const user = await Auth.findByEmail(email);
    if (!user) throw new Error('Пользователь не найден');

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) throw new Error('Неверный пароль');

    const token = Auth.generateToken(user);
    return { token, user: Auth.sanitize(user) };
  }

  // Найти по email
  static async findByEmail(email) {
    const snapshot = await db.collection(COLLECTION)
      .where('email', '==', email)
      .limit(1)
      .get();

    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  // Генерация JWT токена
  static generateToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
  }

  // Верификация токена
  static verifyToken(token) {
    return jwt.verify(token, JWT_SECRET);
  }

  // Убрать пароль из ответа
  static sanitize(user) {
    const { password, ...safe } = user;
    return safe;
  }
}

module.exports = Auth;