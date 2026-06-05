const db = require('../db');

const COLLECTION = 'requests';

class Request {
  constructor(data) {
    this.listing_id     = data.listing_id;
    this.owner_id       = data.owner_id;
    this.requester_id   = data.requester_id;
    this.requester_name = data.requester_name;
    this.listing_title  = data.listing_title;
    this.status         = data.status || 'pending'; // 'pending' | 'accepted' | 'declined'
    this.created_at     = data.created_at || new Date().toISOString();
  }

  validate() {
    const errors = [];
    if (!this.listing_id)   errors.push('listing_id обязательно');
    if (!this.owner_id)     errors.push('owner_id обязательно');
    if (!this.requester_id) errors.push('requester_id обязательно');
    return errors;
  }

  // Создать запрос (или вернуть существующий pending)
  static async create({ listing_id, owner_id, requester_id, requester_name, listing_title }) {
    // Нельзя подать запрос на свою книгу
    if (owner_id === requester_id) {
      throw new Error('Нельзя запросить собственное объявление');
    }

    // Проверяем — нет ли уже активного запроса от этого пользователя
    const existing = await db.collection(COLLECTION)
      .where('listing_id', '==', listing_id)
      .where('requester_id', '==', requester_id)
      .where('status', '==', 'pending')
      .limit(1)
      .get();

    if (!existing.empty) {
      const doc = existing.docs[0];
      return { id: doc.id, ...doc.data(), _already_exists: true };
    }

    const request = new Request({ listing_id, owner_id, requester_id, requester_name, listing_title });
    const errors = request.validate();
    if (errors.length > 0) throw new Error(errors.join(', '));

    const docRef = await db.collection(COLLECTION).add({ ...request });
    return { id: docRef.id, ...request };
  }

  // Входящие запросы для владельца (pending)
  static async findIncoming(owner_id) {
    const snapshot = await db.collection(COLLECTION)
      .where('owner_id', '==', owner_id)
      .where('status', '==', 'pending')
      .orderBy('created_at', 'desc')
      .get();

    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  // Все запросы пользователя (которые он сам подавал)
  static async findByRequester(requester_id) {
    const snapshot = await db.collection(COLLECTION)
      .where('requester_id', '==', requester_id)
      .orderBy('created_at', 'desc')
      .get();

    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  // Принять или отклонить запрос
  static async updateStatus(id, status, owner_id) {
    if (!['accepted', 'declined'].includes(status)) {
      throw new Error('Статус должен быть accepted или declined');
    }

    const doc = await db.collection(COLLECTION).doc(id).get();
    if (!doc.exists) throw new Error('Запрос не найден');

    const data = doc.data();

    // Только владелец объявления может менять статус
    if (data.owner_id !== owner_id) {
      throw new Error('Нет прав для изменения этого запроса');
    }

    await db.collection(COLLECTION).doc(id).update({ status });
    return { id, ...data, status };
  }
}

module.exports = Request;