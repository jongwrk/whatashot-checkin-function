const { Timestamp } = require("firebase-admin/firestore");
const { DB } = require("../init");
const {
  default: camelcaseKeys,
} = require("camelcase-keys");

const COLLECTION = "checkin";

async function readTodayCheckinList() {
  const { start, end } = _getDateTimeRange();

  const snapshot = await DB.collection(COLLECTION)
    .where("is_visible", "==", true)
    .where("checkin_dt", ">=", start)
    .where("checkin_dt", "<", end)
    .orderBy("checkin_dt", "desc")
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

async function createCheckinList(memberTicketList) {
  const batch = DB.batch();
  const now = Timestamp.now();

  memberTicketList.forEach((memberTicket) => {
    const doc = DB.collection(COLLECTION).doc();

    batch.set(doc, {
      uid: memberTicket.uid,
      utid: memberTicket.id,
      mid: memberTicket.mid,
      manager: memberTicket.manager,
      is_manual: true,
      is_last: memberTicket.remain_count === 1,
      state: "RESERVE",
      checkin_dt: now,
      is_visible: true,
      cdt: now,
      udt: now,
    });
  });

  await batch.commit();
}

async function updateCheckin(id, state) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      state,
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
  readTodayCheckinList,
  createCheckinList,
  updateCheckin,
};

function _getDateTimeRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return {
    start: Timestamp.fromDate(start),
    end: Timestamp.fromDate(end),
  };
}
