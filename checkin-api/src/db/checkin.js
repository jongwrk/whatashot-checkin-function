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

async function createCheckinList(memberTicketList) {
  const batch = DB.batch();
  const now = Timestamp.now();

  memberTicketList.map((memberTicket) => {
    const doc = DB.collection(COLLECTION).doc();

    batch.set(doc, {
      uid: memberTicket.uid,
      mtid: memberTicket.id,
      state: "RESERVE",
      is_last: memberTicket.remain_count === 1,
      is_visible: true,
      checkin_dt: now,
      cdt: now,
      udt: now,
    });
  });

  await batch.commit();
}

async function updateCheckin(cid, state) {
  try {
    await DB.collection(COLLECTION).doc(cid).update({
      state,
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
