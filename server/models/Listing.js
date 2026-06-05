const db = require('../db');
const COLLECTION = 'listings';

// Допустимые значения enum-полей
const TYPES = ['book', 'notes'];
const CONDITIONS = ['excellent', 'good', 'fair'];
const DEAL_TYPES = ['free', 'exchange'];
const STATUSES = ['active', 'transferred'];

class Listing {
  constructor(data) {
    this.user_id = data.user_id;
    this.title = data.title;
    this.subject = data.subject || null;
    this.course = data.course ? Number(data.course) : null;
    this.type = data.type;
    this.condition = data.condition;
    this.deal_type = data.deal_type;
    this.photo_url = data.photo_url || null;
    this.university = data.university || null;
    this.status = 'active';
    this.created_at = data.created_at || new Date().toISOString();
  }

  // Валидация полей
  validate() {
    const errors = [];
    if (!this.title) errors.push('title обязательно');
    if (!this.user_id) errors.push('user_id обязательно');
    if (!TYPES.includes(this.type)) errors.push(`type должен быть одним из: ${TYPES.join(', ')}`);
    if (!CONDITIONS.includes(this.condition)) errors.push(`condition должен быть одним из: ${CONDITIONS.join(', ')}`);
    if (!DEAL_TYPES.includes(this.deal_type)) errors.push(`deal_type должен быть одним из: ${DEAL_TYPES.join(', ')}`);
    return errors;
  }

  // Создать объявление
  static async create(data) {
    const listing = new Listing(data);
    const errors = listing.validate();
    if (errors.length > 0) throw new Error(errors.join(', '));

    const docRef = await db.collection(COLLECTION).add({ ...listing });
    return { id: docRef.id, ...listing };
  }

  // Получить все активные объявления с фильтрами
  static async findAll({ search, course, type, university } = {}) {
    let query = db.collection(COLLECTION).where('status', '==', 'active');

    if (type && TYPES.includes(type)) query = query.where('type', '==', type);
    if (course) query = query.where('course', '==', Number(course));

    const snapshot = await query.get();
    let listings = [];

    snapshot.forEach(doc => {
      listings.push({ id: doc.id, ...doc.data() });
    });

    // Поиск по тексту — Firestore не поддерживает LIKE
    if (search) {
      const q = search.toLowerCase();
      listings = listings.filter(l =>
        l.title?.toLowerCase().includes(q) ||
        l.subject?.toLowerCase().includes(q)
      );
    }

    // Фильтр по университету
    if (university) {
      listings = listings.filter(l => l.university === university);
    }

    // Сортировка — новые сверху
    listings.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return listings;
  }

  // Найти объявление по id + подтянуть владельца
  static async findById(id) {
    const doc = await db.collection(COLLECTION).doc(id).get();
    if (!doc.exists) return null;

    const listing = { id: doc.id, ...doc.data() };

    // Подтягиваем владельца
    if (listing.user_id) {
      const userDoc = await db.collection('users').doc(listing.user_id).get();
      if (userDoc.exists) {
        listing.owner = { id: userDoc.id, ...userDoc.data() };
      }
    }

    return listing;
  }

  // Найти объявления конкретного пользователя
  static async findByUserId(userId) {
    const snapshot = await db.collection(COLLECTION)
      .where('user_id', '==', userId)
      .get();

    const listings = [];
    snapshot.forEach(doc => {
      listings.push({ id: doc.id, ...doc.data() });
    });

    listings.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return listings;
  }

  // Обновить статус объявления
  static async updateStatus(id, status) {
    if (!STATUSES.includes(status)) {
      throw new Error(`status должен быть одним из: ${STATUSES.join(', ')}`);
    }

    const docRef = db.collection(COLLECTION).doc(id);
    const doc = await docRef.get();
    if (!doc.exists) return null;

    await docRef.update({ status });
    return { id, status };
  }
}

module.exports = Listing;