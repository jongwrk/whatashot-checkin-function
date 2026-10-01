const { Timestamp } = require("firebase-admin/firestore");
const {
  default: camelcaseKeys,
} = require("camelcase-keys");
//
const { DB } = require("../init");

const COLLECTION = "ticket_price";

async function readTicketPriceList() {
  const snapshot = await DB.collection(COLLECTION)
    .where("is_visible", "==", true)
    .get();

  if (snapshot.empty) {
    return [];
  }

  const dataList = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  return camelcaseKeys(dataList, { deep: true });
}

async function createTicketPrice(id, priceList) {
  const now = Timestamp.now();

  await DB.collection(COLLECTION).doc(id).create({
    price_list: priceList,
    is_visible: true,
    cdt: now,
    udt: now,
  });
}

async function updateTicketPrice(id, priceList) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      price_list: priceList,
      udt: Timestamp.now(),
    });
  } catch (e) {
    if (e.code === 5 || e.code === "not-found") {
      return null;
    }

    throw e;
  }
}

async function deleteTicketPricee(id) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      is_visible: false,
      udt: Timestamp.now(),
    });
  } catch (e) {
    if (e.code === 5 || e.code === "not-found") {
      return null;
    }

    throw e;
  }
}

module.exports = {
  readTicketPriceList,
  createTicketPrice,
  updateTicketPrice,
  deleteTicketPricee,
};
