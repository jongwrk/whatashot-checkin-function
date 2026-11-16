const { DB } = require("../init");

const COLLECTION = "ticket";

async function readTicket(id) {
  const doc = await DB.collection(COLLECTION).doc(id).get();

  if (!doc.exists) {
    return null;
  }

  const data = { id: doc.id, ...doc.data() };

  if (data.is_visible === false) {
    return null;
  }

  return data;
}

module.exports = {
  readTicket,
};
