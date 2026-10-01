const { Timestamp } = require("firebase-admin/firestore");
const {
  default: camelcaseKeys,
} = require("camelcase-keys");
//
const { DB } = require("../init");

const COLLECTION = "ticket";

async function readTicketList() {
  const snapshot = await DB.collection(COLLECTION)
    .where("is_visible", "==", true)
    .orderBy("cdt", "desc")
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

async function createTicket(
  format,
  lesson,
  price,
  weeklyCount,
  monthlyCount,
  totalCount,
  duration,
) {
  const id = `${format === "REGULAR" ? "REG" : "CPN"}_${lesson === "GROUP" ? "GRP" : "PRI"}_WEEK${weeklyCount}_MONTH${monthlyCount}_TOTAL${totalCount}_DAY${duration}`;

  const now = Timestamp.now();

  await DB.collection(COLLECTION).doc(id).create({
    format,
    lesson,
    price,
    duration,
    weekly_count: weeklyCount,
    monthly_count: monthlyCount,
    total_count: totalCount,
    is_visible: true,
    cdt: now,
    udt: now,
  });

  return id;
}

async function updateTicket(
  id,
  format,
  lesson,
  price,
  weeklyCount,
  monthlyCount,
  totalCount,
  durtaion,
) {
  try {
    const now = Timestamp.now();

    await DB.collection(COLLECTION).doc(id).update({
      format,
      lesson,
      price,
      durtaion,
      weekly_count: weeklyCount,
      monthly_count: monthlyCount,
      total_count: totalCount,
      udt: now,
    });

    return true;
  } catch (e) {
    if (e.code === 5 || e.code === "not-found") {
      return null;
    }

    throw e;
  }
}

async function deleteTicket(id) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      is_visible: false,
      udt: Timestamp.now(),
    });

    return true;
  } catch (e) {
    if (e.code === 5 || e.code === "not-found") {
      return null;
    }

    throw e;
  }
}

module.exports = {
  readTicketList,
  createTicket,
  updateTicket,
  deleteTicket,
};
