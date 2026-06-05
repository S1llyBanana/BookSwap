// ─────────────────────────────────────────
// BookSwap — app.js
// Глобальный стейт, API, хелперы
// Подключается на каждой странице
// ─────────────────────────────────────────

const API_BASE = '/api';

// ─────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────

const Auth = {
  getToken() {
    return localStorage.getItem('bs_token');
  },
  getUser() {
    const u = localStorage.getItem('bs_user');
    return u ? JSON.parse(u) : null;
  },
  save(token, user) {
    localStorage.setItem('bs_token', token);
    localStorage.setItem('bs_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('bs_token');
    localStorage.removeItem('bs_user');
  },
  isLoggedIn() {
    return !!this.getToken();
  },
  headers() {
    return {
      'Content-Type': 'application/json',
      ...(this.getToken() ? { Authorization: `Bearer ${this.getToken()}` } : {})
    };
  }
};

// ─────────────────────────────────────────
// API
// ─────────────────────────────────────────

const API = {
  async request(method, path, body = null) {
    const opts = {
      method,
      headers: Auth.headers()
    };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(API_BASE + path, opts);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
    return data;
  },

  // Auth
  register(payload)  { return this.request('POST', '/auth/register', payload); },
  login(payload)     { return this.request('POST', '/auth/login', payload); },
  me()               { return this.request('GET',  '/auth/me'); },

  // Listings
  getListings(params = {}) {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v))
    ).toString();
    return this.request('GET', `/listings${qs ? '?' + qs : ''}`);
  },
  getListing(id)     { return this.request('GET',  `/listings/${id}`); },
  createListing(payload) { return this.request('POST', '/listings', payload); },
  updateStatus(id, status) { return this.request('PATCH', `/listings/${id}/status`, { status }); },
  getUserListings(userId) { return this.request('GET', `/users/${userId}/listings`); },

  // Requests
  createRequest(payload)    { return this.request('POST',  '/requests', payload); },
  getIncomingRequests()     { return this.request('GET',   '/requests/incoming'); },
  getMyRequests()           { return this.request('GET',   '/requests/my'); },
  updateRequest(id, status) { return this.request('PATCH', `/requests/${id}`, { status }); },

  // Reviews
  getUserReviews(userId) { return this.request('GET', `/users/${userId}/reviews`); }
};

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  });
}

function formatDateShort(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit', month: '2-digit'
  });
}

function typeBadge(type) {
  return type === 'book' ? 'Книга' : 'Конспект';
}

function dealBadge(dealType) {
  return dealType === 'free' ? 'Бесплатно' : 'Обмен';
}

function conditionLabel(condition) {
  const map = { excellent: 'Отличное', good: 'Хорошее', fair: 'Удовлетворительное' };
  return map[condition] || condition;
}

function getInitial(name) {
  return name ? name.charAt(0).toUpperCase() : '?';
}

// Редирект если не авторизован
function requireAuth(redirectTo) {
  if (!Auth.isLoggedIn()) {
    sessionStorage.setItem('bs_redirect', redirectTo || window.location.href);
    // Открываем модалку логина если она есть на странице
    if (window.__vueApp && window.__vueApp.openLogin) {
      window.__vueApp.openLogin();
    }
    return false;
  }
  return true;
}

// Построить query string для перехода на поиск
function buildSearchUrl(params = {}) {
  const qs = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v))
  ).toString();
  return `/pages/search.html${qs ? '?' + qs : ''}`;
}

// ─────────────────────────────────────────
// AUTH MODAL MIXIN
// Используется на каждой странице
// ─────────────────────────────────────────

const AuthModalMixin = {
  data() {
    return {
      // Modal state
      showAuthModal: false,
      authMode: 'login', // 'login' | 'register'

      // Login form
      loginEmail: '',
      loginPassword: '',
      loginError: '',
      loginLoading: false,

      // Register form
      regName: '',
      regEmail: '',
      regPassword: '',
      regUniversity: '',
      regError: '',
      regLoading: false,

      // Current user
      currentUser: Auth.getUser(),
    };
  },

  methods: {
    openLogin() {
      this.authMode = 'login';
      this.loginError = '';
      this.showAuthModal = true;
    },
    openRegister() {
      this.authMode = 'register';
      this.regError = '';
      this.showAuthModal = true;
    },
    closeAuth() {
      this.showAuthModal = false;
      this.loginEmail = this.loginPassword = this.loginError = '';
      this.regName = this.regEmail = this.regPassword = this.regUniversity = this.regError = '';
    },
    logout() {
      Auth.clear();
      this.currentUser = null;
      window.location.href = '/';
    },

    async submitLogin() {
      this.loginError = '';
      this.loginLoading = true;
      try {
        const { token, user } = await API.login({
          email: this.loginEmail,
          password: this.loginPassword
        });
        Auth.save(token, user);
        this.currentUser = user;
        this.closeAuth();
        // Возврат после логина
        const redirect = sessionStorage.getItem('bs_redirect');
        if (redirect) {
          sessionStorage.removeItem('bs_redirect');
          window.location.href = redirect;
        } else {
          window.location.reload();
        }
      } catch (e) {
        this.loginError = e.message;
      } finally {
        this.loginLoading = false;
      }
    },

    async submitRegister() {
      this.regError = '';
      this.regLoading = true;
      try {
        const { token, user } = await API.register({
          name: this.regName,
          email: this.regEmail,
          password: this.regPassword,
          university: this.regUniversity
        });
        Auth.save(token, user);
        this.currentUser = user;
        this.closeAuth();
        window.location.reload();
      } catch (e) {
        this.regError = e.message;
      } finally {
        this.regLoading = false;
      }
    }
  }
};

// ─────────────────────────────────────────
// AUTH MODAL TEMPLATE (общий HTML)
// ─────────────────────────────────────────

const AUTH_MODAL_TEMPLATE = `
<!-- Auth Modal -->
<div v-if="showAuthModal"
     class="fixed inset-0 z-50 flex items-center justify-center"
     @click.self="closeAuth">
  <div class="absolute inset-0 bg-black/50"></div>
  <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-8">

    <!-- Close -->
    <button @click="closeAuth"
            class="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>

    <!-- Toggle tabs -->
    <div class="flex mb-6 bg-gray-100 rounded-xl p-1">
      <button @click="authMode='login'"
              :class="authMode==='login'
                ? 'bg-white shadow text-gray-900 font-semibold'
                : 'text-gray-500 hover:text-gray-700'"
              class="flex-1 py-2 rounded-lg text-sm transition-all">
        Войти
      </button>
      <button @click="authMode='register'"
              :class="authMode==='register'
                ? 'bg-white shadow text-gray-900 font-semibold'
                : 'text-gray-500 hover:text-gray-700'"
              class="flex-1 py-2 rounded-lg text-sm transition-all">
        Зарегистрироваться
      </button>
    </div>

    <!-- LOGIN -->
    <div v-if="authMode==='login'">
      <h2 class="text-2xl font-bold text-gray-900 mb-6">Вход</h2>
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input v-model="loginEmail" type="email" placeholder="your@email.com"
                 class="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Пароль</label>
          <input v-model="loginPassword" type="password" placeholder="••••••••"
                 @keyup.enter="submitLogin"
                 class="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent" />
        </div>
        <p v-if="loginError" class="text-red-500 text-sm">{{ loginError }}</p>
        <button @click="submitLogin" :disabled="loginLoading"
                class="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold text-sm hover:bg-gray-700 transition disabled:opacity-50">
          {{ loginLoading ? 'Входим...' : 'Войти' }}
        </button>
      </div>
    </div>

    <!-- REGISTER -->
    <div v-if="authMode==='register'">
      <h2 class="text-2xl font-bold text-gray-900 mb-6">Регистрация</h2>
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Имя</label>
          <input v-model="regName" type="text" placeholder="Иван Иванов"
                 class="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input v-model="regEmail" type="email" placeholder="your@email.com"
                 class="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Пароль</label>
          <input v-model="regPassword" type="password" placeholder="••••••••"
                 class="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Университет <span class="text-gray-400">(необязательно)</span></label>
          <input v-model="regUniversity" type="text" placeholder="СФУ, КГУ..."
                 class="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent" />
        </div>
        <p v-if="regError" class="text-red-500 text-sm">{{ regError }}</p>
        <button @click="submitRegister" :disabled="regLoading"
                class="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold text-sm hover:bg-gray-700 transition disabled:opacity-50">
          {{ regLoading ? 'Создаём аккаунт...' : 'Зарегистрироваться' }}
        </button>
      </div>
    </div>

  </div>
</div>
`;

// ─────────────────────────────────────────
// HEADER TEMPLATE (общий)
// ─────────────────────────────────────────

const HEADER_TEMPLATE = `
<header class="bg-white border-b border-gray-200 sticky top-0 z-40">
  <div class="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
    <a href="/" class="text-xl font-bold text-gray-900 tracking-tight">BookSwap</a>
    <nav class="flex items-center gap-3">
      <template v-if="!currentUser">
        <button @click="openLogin"
                class="text-sm font-medium text-gray-600 hover:text-gray-900 px-4 py-2 rounded-xl hover:bg-gray-100 transition">
          Войти
        </button>
        <button @click="openRegister"
                class="text-sm font-semibold bg-gray-900 text-white px-4 py-2 rounded-xl hover:bg-gray-700 transition">
          Зарегистрироваться
        </button>
      </template>
      <template v-else>
        <a href="/pages/post.html"
           class="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-xl hover:bg-gray-100 transition hidden sm:block">
          + Объявление
        </a>
        <a href="/pages/profile.html"
           class="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900">
          <div class="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-bold">
            {{ getInitial(currentUser.name) }}
          </div>
          <span class="hidden sm:block">{{ currentUser.name }}</span>
        </a>
        <button @click="logout"
                class="text-sm text-gray-400 hover:text-gray-600 px-2 py-2 rounded-xl hover:bg-gray-100 transition">
          Выйти
        </button>
      </template>
    </nav>
  </div>
</header>
`;

// ─────────────────────────────────────────
// FOOTER TEMPLATE (общий)
// ─────────────────────────────────────────

const FOOTER_TEMPLATE = `
<footer class="bg-gray-50 border-t border-gray-200 mt-16">
  <div class="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
    <span class="text-sm font-bold text-gray-900">BookSwap</span>
    <div class="flex gap-6 text-sm text-gray-500">
      <a href="#" class="hover:text-gray-700 transition">О проекте</a>
      <a href="#" class="hover:text-gray-700 transition">Контакты</a>
      <a href="#" class="hover:text-gray-700 transition">Правила</a>
    </div>
  </div>
</footer>
`;

// ─────────────────────────────────────────
// LISTING CARD TEMPLATE (переиспользуемый)
// ─────────────────────────────────────────

function listingCardHTML(listing) {
  const dealColor = listing.deal_type === 'free'
    ? 'bg-green-100 text-green-700'
    : 'bg-blue-100 text-blue-700';
  const typeColor = 'bg-gray-100 text-gray-600';

  return `
    <a href="/pages/listing.html?id=${listing.id}"
       class="block bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-md hover:border-gray-300 transition-all group">
      <div class="bg-gray-100 h-40 flex items-center justify-center text-gray-400 text-4xl group-hover:bg-gray-50 transition">
        📚
      </div>
      <div class="p-4">
        <h3 class="font-semibold text-gray-900 text-sm leading-snug mb-1 line-clamp-2">${listing.title}</h3>
        <p class="text-xs text-gray-500 mb-3">${listing.university || 'Университет не указан'}</p>
        <div class="flex gap-2 flex-wrap">
          <span class="text-xs px-2 py-1 rounded-full ${typeColor}">${typeBadge(listing.type)}</span>
          <span class="text-xs px-2 py-1 rounded-full ${dealColor}">${dealBadge(listing.deal_type)}</span>
        </div>
      </div>
    </a>
  `;
}

// Экспортируем всё в window для доступа из других скриптов
window.BS = { Auth, API, AuthModalMixin, formatDate, formatDateShort, typeBadge, dealBadge, conditionLabel, getInitial, requireAuth, buildSearchUrl, listingCardHTML };
window.AUTH_MODAL_TEMPLATE = AUTH_MODAL_TEMPLATE;
window.HEADER_TEMPLATE = HEADER_TEMPLATE;
window.FOOTER_TEMPLATE = FOOTER_TEMPLATE;