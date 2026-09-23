const { DB } = require("../init");

const COLLECTION = "ticket_price";

async function readTicketPrice(tid) {
  const doc = await DB.collection(COLLECTION)
    .doc(tid)
    .get();

  if (!doc.exists) {
    return null;
  }

  const data = doc.data();

  if (data.is_visible === false) {
    return null;
  }

  return data;
}

module.exports = {
  readTicketPrice,
};
