const {
  default: camelcaseKeys,
} = require("camelcase-keys");
//
const { DB } = require("../init");

const COLLECTION = "manager";

async function readManager(id) {
  const doc = await DB.collection(COLLECTION).doc(id).get();

  if (!doc.exists) {
    return null;
  }

  const data = { id: doc.id, ...doc.data() };
  if (data.is_visible === false) {
    return;
  }

  return camelcaseKeys(data, { deep: true });
}

module.exports = {
  readManager,
};
