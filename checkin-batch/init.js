const {
  getApps,
  initializeApp,
} = require("firebase-admin/app");
// const { getAuth } = require("firebase-admin/auth");
const {
  getFirestore,
} = require("firebase-admin/firestore");
// const { getStorage } = require("firebase-admin/storage");
const logger = require("firebase-functions/logger");

if (!getApps().length) {
  initializeApp();
}

// const AUTH = getAuth();
const DB = getFirestore();
// const STORAGE = getStorage();

module.exports = {
  // AUTH,
  DB,
  // STORAGE,
  logger,
};
