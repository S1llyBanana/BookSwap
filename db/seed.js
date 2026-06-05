const User = require('../server/models/User');
const Listing = require('../server/models/Listing');

const usersData = [
  {
    id: 'user_1',
    name: 'Анна Петрова',
    phone: '+79001112233',
    university: 'СФУ',
    rating: 4.8,
    created_at: '2024-09-01'
  },
  {
    id: 'user_2',
    name: 'Дмитрий Иванов',
    phone: '+79002223344',
    university: 'СФУ',
    rating: 4.5,
    created_at: '2024-09-05'
  },
  {
    id: 'user_3',
    name: 'Мария Сидорова',
    phone: '+79003334455',
    university: 'КГУ',
    rating: 5.0,
    created_at: '2024-10-01'
  }
];

const listingsData = [
  {
    user_id: 'user_2',
    title: 'Математический анализ. Том 1',
    subject: 'Математика',
    course: 1,
    type: 'book',
    condition: 'good',
    deal_type: 'free',
    university: 'СФУ',
    created_at: new Date('2024-10-10').toISOString()
  },
  {
    user_id: 'user_3',
    title: 'Физика. Механика и термодинамика',
    subject: 'Физика',
    course: 2,
    type: 'book',
    condition: 'excellent',
    deal_type: 'exchange',
    university: 'КГУ',
    created_at: new Date('2024-10-12').toISOString()
  },
  {
    user_id: 'user_1',
    title: 'Конспекты по линейной алгебре',
    subject: 'Линейная алгебра',
    course: 1,
    type: 'notes',
    condition: 'excellent',
    deal_type: 'free',
    university: 'СФУ',
    created_at: new Date('2024-10-15').toISOString()
  }
];

async function seed() {
  console.log('🌱 Начинаем заполнение базы данных...\n');

  console.log('👤 Создаём пользователей...');
  for (const userData of usersData) {
    const { id, ...data } = userData;
    await User.createWithId(id, data);
    console.log(`   ✅ ${userData.name}`);
  }

  console.log('\n📚 Создаём объявления...');
  for (const listingData of listingsData) {
    const listing = await Listing.create(listingData);
    console.log(`   ✅ ${listing.title} (id: ${listing.id})`);
  }

  console.log('\n✅ База данных заполнена успешно!');
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Ошибка при заполнении базы:', err);
  process.exit(1);
});