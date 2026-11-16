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

  const keyword = _genSearchKeyword(name);

  await DB.collection(COLLECTION).add({
    name,
    keyword,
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

async function searchMemberList(
  name,
  state,
  mid,
  lastId,
  direction,
) {
  let baseQuery = DB.collection(COLLECTION).where(
    "is_visible",
    "==",
    true,
  );

  if (name && name.trim() !== "") {
    baseQuery = baseQuery.where(
      "keyword",
      "array-contains",
      name.trim(),
    );
  }

  if (state && state !== "ALL") {
    baseQuery = baseQuery.where("state", "==", state);
  }

  if (mid && mid !== "ALL") {
    baseQuery = baseQuery.where("mid", "==", mid);
  }

  const countshot = await baseQuery.count().get();
  const count = countshot.data().count;
  if (count === 0) {
    return { count, dataList: [] };
  }

  let q = baseQuery.orderBy("cdt", "desc");

  if (lastId) {
    try {
      const lastDoc = await DB.collection(COLLECTION)
        .doc(lastId)
        .get();

      if (lastDoc.exists) {
        if (direction === "NEXT") {
          q = q.startAfter(lastDoc).limit(20);
        } else {
          q = q.endBefore(lastDoc).limitToLast(20);
        }
      } else {
        q = q.limit(20);
      }
    } catch {
      q = q.limit(20);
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

async function searchMemberListByName(name) {
  const snapshot = await DB.collection(COLLECTION)
    .where("is_visible", "==", true)
    .where("keyword", "array-contains", name)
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

async function searchEnableMemberListByName(name) {
  const snapshot = await DB.collection(COLLECTION)
    .where("is_visible", "==", true)
    .where("state", "in", ["NEW", "RENEW"])
    .where("keyword", "array-contains", name)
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

async function readMemberCount() {
  const snapshot = await DB.collection(COLLECTION)
    .where("is_visible", "==", true)
    .count()
    .get();

  const count = snapshot.data().count;

  return count;
}

async function updateMemberState(id, state) {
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
  readMember,
  readMemberList,
  createMember,
  updateMember,
  updateMemberState,
  deleteMember,
  searchMemberList,
  searchMemberListByName,
  searchEnableMemberListByName,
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

function _genSearchKeyword(name) {
  const list = [];
  for (let i = 0; i < name.length; i++) {
    for (let j = i + 1; j <= name.length; j++) {
      list.push(name.substring(i, j));
    }
  }

  return list;
}
