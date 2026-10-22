const {
  Timestamp,
  FieldPath,
} = require("firebase-admin/firestore");
const { DB } = require("../init");
const {
  default: camelcaseKeys,
} = require("camelcase-keys");

const COLLECTION = "member";

async function createMember(
  name,
  phone,
  mid,
  gender,
  memo,
  target_day_list,
) {
  const now = Timestamp.now();

  await DB.collection(COLLECTION).add({
    name,
    phone,
    mid,
    gender,
    memo,
    target_day_list,
    state: "PEND", // PEND | NEW | RENEW | WAIT | EXIT
    last_payment: null,
    total_payment: null,
    wait_dt: null, // 결제 대기 전환일
    exit_dt: null, // 탈퇴일
    is_agree_terms: true,
    is_agree_privacy: true,
    agree_dt: now,
    is_visible: true,
    cdt: now,
    udt: now,
  });
}

async function readMember(id) {
  const doc = await DB.collection(COLLECTION).doc(id).get();

  if (!doc.exists) {
    return null;
  }

  const data = { id: doc.id, ...doc.data() };

  if (data.is_visible === false) {
    return null;
  }

  return camelcaseKeys(data, { deep: true });
}

async function readMemberExistByPhone(phone) {
  const snapshot = await DB.collection(COLLECTION)
    .where("phone", "==", phone)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const data = snapshot.docs[0].data();

  return data;
}

async function readMemberList(list) {
  const dataList = [];

  const sliceList = _sliceArray(list);

  for (const slice of sliceList) {
    const snapshot = await DB.collection(COLLECTION)
      .where(FieldPath.documentId(), "in", slice)
      .get();

    snapshot.docs.forEach((doc) => {
      const data = doc.data();

      if (
        data.is_visible == true &&
        data.state !== "EXIT"
      ) {
        dataList.push({ id: doc.id, ...data });
      }
    });
  }

  return camelcaseKeys(dataList, { deep: true });
}

async function updateMember(
  id,
  name,
  phone,
  mid,
  gender,
  memo,
  target_day_list,
) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      name,
      phone,
      mid,
      gender,
      memo,
      target_day_list,
    });

    return true;
  } catch (e) {
    if (e.code === 5 || e.code === "not-found") {
      return null;
    }

    throw e;
  }
}

async function deleteMember(id) {
  try {
    await DB.collection(COLLECTION)
      .doc(id)
      .update({ is_visible: false, udt: Timestamp.now() });

    return true;
  } catch (e) {
    if (e.code === 5 || e.code === "not-found") {
      return null;
    }

    throw e;
  }
}

async function searchMemberListByName(
  name,
  state,
  mid,
  lastId,
  direction,
) {
  let q = DB.collection(COLLECTION).where(
    "is_visible",
    "==",
    true,
  );

  if (name) {
    q = q.where("name", "==", name);
  }

  if (state !== "ALL") {
    q = q.where("state", "==", state);
  }

  if (mid !== "ALL") {
    q = q.where("mid", "==", mid);
  }

  q = q.orderBy("cdt", "desc");

  const countshot = await q.count().get();
  const count = countshot.data().count;
  if (count === 0) {
    return { count };
  }

  if (lastId) {
    const lastDoc = await DB.collection(COLLECTION)
      .doc(lastId)
      .get();

    if (lastDoc.exists) {
      if (direction === "NEXT") {
        q = q.startAfter(lastDoc).limit(20);
      } else {
        q = q.endBefore(lastDoc).limitToLast(20);
      }
    }
  } else {
    q = q.limit(20);
  }

  const snapshot = await q.get();

  if (snapshot.empty) {
    return { count, dataList: [] };
  }

  const dataList = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  return {
    count,
    dataList: camelcaseKeys(dataList, { deep: true }),
  };
}

async function readMemberCount() {
  const snapshot = await DB.collection(COLLECTION)
    .where("is_visible", "==", true)
    .count()
    .get();

  const count = snapshot.data().count;

  return count;
}

module.exports = {
  readMember,
  readMemberList,
  createMember,
  updateMember,
  deleteMember,
  searchMemberListByName,
  readMemberExistByPhone,
  readMemberCount,
};

function _sliceArray(array, size = 30) {
  const list = [];

  for (let i = 0; i < array.length; i += size) {
    const slice = array.slice(i, i + size);

    list.push(slice);
  }

  return list;
}
