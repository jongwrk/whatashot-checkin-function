const {
  onSchedule,
} = require("firebase-functions/v2/scheduler");
const {
  Timestamp,
  CollectionGroup,
} = require("firebase-admin/firestore");
//
const { logger, DB } = require("../../init");

const FUNCTION_NAME = process.env.FUNCTION_NAME;

module.exports = onSchedule(
  {
    schedule: "0 4 * * *",
    timeZone: "Asia/Seoul",
  },
  async () => {
    logger.log(`[${FUNCTION_NAME}] function started`);

    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const range = Timestamp.fromDate(today);

      const snapshot = await DB.collection("member_ticket")
        .where("state", "==", "USE")
        .where("end_dt", "<=", range)
        .where("is_visible", "==", true)
        .get();

      if (snapshot.empty) {
        logger.log(`[${FUNCTION_NAME}] no data to process`);
        return;
      }

      const batch = DB.batch();
      const uidSet = new Set();
      const targetDocSet = new Set(
        snapshot.docs.map((doc) => doc.id),
      );

      const now = Timestamp.now();
      snapshot.docs.forEach((doc) => {
        const data = doc.data();

        batch.update(doc.ref, {
          state: "EXPIRE",
          udt: now,
        });

        if (data.uid) {
          uidSet.add(data.uid);
        }
      });

      /// 다른 회원권 여부 검사, 없으면 회원 상태 변경
      const uidList = Array.from(uidSet);
      const promiseList = uidList.map(async (uid) => {
        const activeTicketSnapshot = await DB.collection(
          "member_ticket",
        )
          .where("uid", "==", uid)
          .where("state", "==", "USE")
          .where("is_visible", "==", true)
          .get();

        const hasOther = activeTicketSnapshot.docs.some(
          (doc) => !targetDocSet.has(doc.id),
        );

        return { uid, hasOther };
      });

      const result = await Promise.all(promiseList);
      result.forEach(({ uid, hasOther }) => {
        if (!hasOther) {
          const memberDoc =
            DB.collection("member").doc(uid);

          batch.update(memberDoc, {
            state: "WAIT",
            udt: now,
          });
        }
      });

      await batch.commit();

      logger.log(
        `[${FUNCTION_NAME}] completed: ${snapshot.docs.length} tickets EXPIRED, members changed to WAIT`,
      );
    } catch (e) {
      logger.error(`[${FUNCTION_NAME}] is failed`, {
        code: e?.code ?? "UNKNOWN_ERROR",
        message: e?.message ?? null,
        stack: e?.stack ?? null,
      });
    }
  },
);
