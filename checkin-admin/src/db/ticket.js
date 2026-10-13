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

  try {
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
  } catch (e) {
    if (e.code === 6 || e.code === "ALREADY_EXISTS") {
      return null;
    } else {
      throw e;
    }
  }
}

async function updateTicket(
  id,
  format,
  lesson,
  price,
  weeklyCount,
  monthlyCount,
  totalCount,
  duration,
) {
  try {
    const now = Timestamp.now();

    await DB.collection(COLLECTION).doc(id).update({
      format,
      lesson,
      price,
      duration,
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

async function restoreTicket(
  id,
  format,
  lesson,
  price,
  weeklyCount,
  monthlyCount,
  totalCount,
  duration,
) {
  const now = Timestamp.now();

  try {
    await DB.collection(COLLECTION).doc(id).update({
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

async function readTicketExistById(id) {
  const doc = await DB.collection(COLLECTION).doc(id).get();

  if (!doc.exists) {
    return false;
  }

  const data = doc.data();

  if (data.is_visible) {
    return null;
  }

  return true;
}

module.exports = {
  readTicketList,
  readTicketExistById,
  createTicket,
  updateTicket,
  deleteTicket,
  restoreTicket,
};
