const admin = require('firebase-admin');
const path = require('path');

let serviceAccount;

if (process.env.NODE_ENV === 'production') {
    // Railway production
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON environment variable is not set');
    }
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
} else {
    // Local development — ключ в КОРНЕ проекта
    try {
        const keyPath = path.join(__dirname, '..', 'serviceAccountKey.json');
        serviceAccount = require(keyPath);
        console.log('✅ Firebase key loaded from:', keyPath);
    } catch (error) {
        throw new Error('Local serviceAccountKey.json not found in project root');
    }
}

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();
module.exports = db;