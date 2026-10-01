const { Timestamp } = require("firebase-admin/firestore");
//
const { DB } = require("../init");
const {
  default: camelcaseKeys,
} = require("camelcase-keys");

const COLLECTION = "checkin_history";

// async function readCheckinHistory(id) {
//   const doc = await DB.collection(COLLECTION).doc(id).get();

//   if (!doc.exists) {
//     return null;
//   }

//   const data = doc.data();

//   if (data.is_visible === false) {
//     return null;
//   }

//   return camelcaseKeys(data, { deep: true });
// }

async function readCheckinHistoryListByUid(uid, day = 30) {
  const range = _getDateTimeRange(day);

  const snapshot = await DB.collection(COLLECTION)
    .where("uid", "==", uid)
    .where("is_visible", "==", true)
    .where("cdt", ">=", range)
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

async function createCheckinHistory(
  uid,
  cid,
  mtid,
  mid,
  manager,
  action,
  weight,
  checkin_dt,
) {
  const now = Timestamp.now();

  const doc = await DB.collection(COLLECTION).add({
    uid,
    cid,
    mtid,
    mid,
    manager,
    action,
    weight,
    checkin_dt,
    is_visible: true,
    cdt: now,
    udt: now,
  });

  return doc;
}

async function updateCheckinHistory(
  id,
  mid,
  manager,
  action,
  weight,
) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      mid,
      manager,
      action,
      weight,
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

async function deleteCheckinHistoryList(
  checkinHistoryList,
) {
  const batch = DB.batch();
  const now = Timestamp.now();

  checkinHistoryList.map((checkinHistory) => {
    const doc = DB.collection(COLLECTION).doc(
      checkinHistory.id,
    );

    batch.update(doc, {
      is_visible: false,
      udt: now,
    });
  });

  await batch.commit();
}

module.exports = {
  // readCheckinHistory,
  readCheckinHistoryListByUid,
  createCheckinHistory,
  updateCheckinHistory,
  deleteCheckinHistoryList,
};

function _getDateTimeRange(day) {
  const now = Timestamp.now();
  const range = day * 24 * 60 * 60;

  const ts = new Timestamp(
    now.seconds - range,
    now.nanoseconds,
  );

  return ts;
}
