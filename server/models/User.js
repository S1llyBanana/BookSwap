const db = require('../db');

const COLLECTION = 'users';

class User {
  constructor(data) {
    this.name = data.name;
    this.phone = data.phone;
    this.university = data.university || null;
    this.rating = data.rating || 0;
    this.created_at = data.created_at || new Date().toISOString();
  }

  // Валидация обязательных полей
  validate() {
    const errors = [];
    if (!this.name) errors.push('name обязательно');
    if (!this.phone) errors.push('phone обязательно');
    return errors;
  }

  // Создать пользователя
  static async create(data) {
    const user = new User(data);
    const errors = user.validate();
    if (errors.length > 0) throw new Error(errors.join(', '));

    const docRef = await db.collection(COLLECTION).add({ ...user });
    return { id: docRef.id, ...user };
  }

  // Создать пользователя с конкретным id
  static async createWithId(id, data) {
    const user = new User(data);
    const errors = user.validate();
    if (errors.length > 0) throw new Error(errors.join(', '));

    await db.collection(COLLECTION).doc(id).set({ ...user });
    return { id, ...user };
  }

  // Найти по id
  static async findById(id) {
    const doc = await db.collection(COLLECTION).doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
  }

  // Найти по номеру телефона
  static async findByPhone(phone) {
    const snapshot = await db.collection(COLLECTION)
      .where('phone', '==', phone)
      .limit(1)
      .get();

    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  // Обновить рейтинг
  static async updateRating(id, rating) {
    const docRef = db.collection(COLLECTION).doc(id);
    const doc = await docRef.get();
    if (!doc.exists) return null;

    await docRef.update({ rating });
    return { id, rating };
  }
}

module.exports = User;