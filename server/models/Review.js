const db = require('../db');
const COLLECTION = 'reviews';

class Review {
  constructor(data) {
    this.reviewer_id = data.reviewer_id;
    this.target_id = data.target_id;
    this.listing_id = data.listing_id;
    this.rating = Number(data.rating);
    this.created_at = data.created_at || new Date().toISOString();
  }

  validate() {
    const errors = [];
    if (!this.reviewer_id) errors.push('reviewer_id обязательно');
    if (!this.target_id) errors.push('target_id обязательно');
    if (!this.listing_id) errors.push('listing_id обязательно');
    if (!this.rating || this.rating < 1 || this.rating > 5) {
      errors.push('rating должен быть числом от 1 до 5');
    }
    return errors;
  }

  // Создать отзыв
  static async create(data) {
    const review = new Review(data);
    const errors = review.validate();
    if (errors.length > 0) throw new Error(errors.join(', '));

    // Нельзя оставить отзыв дважды по одному объявлению
    const existing = await Review.findByReviewerAndListing(
      review.reviewer_id,
      review.listing_id
    );
    if (existing) throw new Error('Вы уже оставили отзыв по этому объявлению');

    const docRef = await db.collection(COLLECTION).add({ ...review });

    // Пересчитываем рейтинг пользователя
    await Review.recalculateRating(review.target_id);

    return { id: docRef.id, ...review };
  }

  // Найти отзыв по reviewer и listing
  static async findByReviewerAndListing(reviewer_id, listing_id) {
    const snapshot = await db.collection(COLLECTION)
      .where('reviewer_id', '==', reviewer_id)
      .where('listing_id', '==', listing_id)
      .limit(1)
      .get();

    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  // Получить все отзывы о пользователе
  static async findByTargetId(targetId) {
    const snapshot = await db.collection(COLLECTION)
      .where('target_id', '==', targetId)
      .get();

    const reviews = [];
    snapshot.forEach(doc => {
      reviews.push({ id: doc.id, ...doc.data() });
    });

    reviews.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return reviews;
  }

  // Пересчитать средний рейтинг пользователя
  static async recalculateRating(userId) {
    const reviews = await Review.findByTargetId(userId);
    if (reviews.length === 0) return;

    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    const rounded = Math.round(avg * 10) / 10;

    await db.collection('users').doc(userId).update({ rating: rounded });
  }
}

module.exports = Review;