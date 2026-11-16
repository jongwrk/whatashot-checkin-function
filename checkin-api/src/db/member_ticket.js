const {
  Timestamp,
  FieldValue,
} = require("firebase-admin/firestore");
const { DB } = require("../init");
const {
  default: camelcaseKeys,
} = require("camelcase-keys");

const COLLECTION = "member_ticket";

async function createMemberTicket(
  uid,
  ticket,
  mid,
  manager,
  start_dt,
  end_dt,
) {
  const now = Timestamp.now();

  await DB.collection(COLLECTION).add({
    uid,
    mid,
    manager,
    tid: ticket.id,
    format: ticket.format,
    lesson: ticket.lesson,
    price: ticket.price,
    weekly_count: ticket.weekly_count,
    monthly_count: ticket.monthly_count,
    total_count: ticket.total_count,
    remain_count: ticket.total_count,
    start_dt,
    end_dt,
    state: "USE",
    is_visible: true,
    cdt: now,
    udt: now,
  });
}

async function readMemberTicket(id) {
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

async function readMemberTicketByUid(uid) {
  const snapshot = await DB.collection(COLLECTION)
    .where("uid", "==", uid)
    .where("state", "==", "USE")
    .where("is_visible", "==", true)
    .orderBy("cdt", "asc")
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const filtered = snapshot.docs.find(
    (doc) => doc.data().remain_count > 0,
  );

  if (!filtered) {
    return null;
  }

  const data = {
    id: snapshot.docs[0].id,
    ...snapshot.docs[0].data(),
  };

  return data;
}

async function readMemberTicketListByUid(uid) {
  const snapshot = await DB.collection(COLLECTION)
    .where("uid", "==", uid)
    .where("is_visible", "==", true)
    .orderBy("cdt", "asc")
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

async function updateMemberTicket(
  id,
  ticket,
  mid,
  manager,
  start_dt,
  end_dt,
) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      mid,
      manager,
      tid: ticket.id,
      format: ticket.format,
      lesson: ticket.lesson,
      price: ticket.price,
      weekly_count: ticket.weekly_count,
      monthly_count: ticket.monthly_count,
      total_count: ticket.total_count,
      start_dt,
      end_dt,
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

async function updateMemberTicketRemainCount(utid, count) {
  try {
    await DB.collection(COLLECTION)
      .doc(utid)
      .update({
        remain_count: FieldValue.increment(count),
        udt: Timestamp.now(),
      });

    return true;
  } catch (e) {
    if (e.code === 5 || e.code === "not-found") {
      return null;
    }
  }
}

async function deleteMemberTicket(id) {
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

async function deleteMemberTicketList(memberTicketList) {
  const batch = DB.batch();
  const now = Timestamp.now();

  memberTicketList.map((memberTicket) => {
    const doc = DB.collection(COLLECTION).doc(
      memberTicket.id,
    );

    batch.update(doc, {
      is_visible: false,
      udt: now,
    });
  });

  await batch.commit();
}

async function searchMemberTicketByUidList(
  uidList,
  format,
  lesson,
) {
  let q = DB.collection(COLLECTION)
    .where("uid", "in", uidList)
    .where("is_visible", "==", true)
    .where("state", "==", "USE");

  if (format !== "ALL") {
    q = q.where("format", "==", format);
  }

  if (lesson !== "ALL") {
    q = q.where("lesson", "==", lesson);
  }

  const snapshot = await q.get();

  if (snapshot.empty) {
    return [];
  }

  const dataList = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  return camelcaseKeys(dataList, { deep: true });
}

module.exports = {
  createMemberTicket,
  readMemberTicket,
  readMemberTicketByUid,
  readMemberTicketListByUid,
  updateMemberTicket,
  updateMemberTicketRemainCount,
  deleteMemberTicket,
  deleteMemberTicketList,
  searchMemberTicketByUidList,
};
