const admin = require("firebase-admin");
const logger = require("firebase-functions/logger");

if (!admin.apps.length) {
  admin.initializeApp();
}

const AUTH = admin.auth();
const DB = admin.firestore();
const STORAGE = admin.storage();

module.exports = {
  AUTH,
  DB,
  STORAGE,
  logger,
};
