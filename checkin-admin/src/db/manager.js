const { Timestamp } = require("firebase-admin/firestore");
const {
  default: camelcaseKeys,
} = require("camelcase-keys");
//
const { DB } = require("../init");

const COLLECTION = "manager";

async function readManagerList() {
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

async function updateManagerState(id, isActive) {
  try {
    await DB.collection(COLLECTION).doc(id).update({
      is_active: isActive,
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

async function createManager(
  id,
  name,
  phone,
  gender,
  email,
) {
  const now = Timestamp.now();

  await DB.collection(COLLECTION).doc(id).create({
    name,
    phone,
    email,
    gender,
    role: "PRO",
    permission: "MANAGER",
    is_active: true,
    is_visible: true,
    cdt: now,
    udt: now,
  });

  return true;
}

module.exports = {
  readManagerList,
  updateManagerState,
  createManager,
};
