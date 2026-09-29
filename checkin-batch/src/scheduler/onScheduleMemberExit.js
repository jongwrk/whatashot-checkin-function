const {
  onSchedule,
} = require("firebase-functions/scheduler");
const { Timestamp } = require("firebase-admin/firestore");
//
const { logger, DB } = require("../../init");

const FUNCTION_NAME = process.env.FUNCTION_NAME;

module.exports = onSchedule(
  {
    schedule: "30 4 * * *",
    timeZone: "Asia/Seoul",
  },
  async () => {
    logger.log(`[${FUNCTION_NAME}] function started`);

    try {
      const today = new Date();
      today.setDate(today.getDate() - 56);

      const range = Timestamp.fromDate(today);

      const snapshot = await DB.collection("member")
        .where("state", "==", "WAIT")
        .where("cdt", ">=", range)
        .where("is_visible", "==", true)
        .get();

      if (snapshot.empty) {
        logger.log(`[${FUNCTION_NAME}] no data to process`);
        return;
      }

      const batch = DB.batch();

      const now = Timestamp.now();
      snapshot.docs.forEach((doc) => {
        batch.update(doc.ref, {
          state: "EXIT",
          exit_dt: now,
          udt: now,
        });
      });

      await batch.commit();
      logger.log(
        `[${FUNCTION_NAME}] completed ${snapshot.docs.length} items change state to EXIT`,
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
