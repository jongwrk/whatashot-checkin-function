const {
  onSchedule,
} = require("firebase-functions/scheduler");
const { Timestamp } = require("firebase-admin/firestore");
//
const { logger, DB } = require("../../init");

const FUNCTION_NAME = process.env.K_SERVICE;

const DAY_OF_WEEK = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
];
const TARGET_STATE = ["NEW", "RENEW"];

module.exports = onSchedule(
  {
    schedule: "0 5 * * *",
    timeZone: "Asia/Seoul",
  },
  async () => {
    logger.log(`[${FUNCTION_NAME}] function started`);

    try {
      const today = new Date();
      const range = DAY_OF_WEEK[today.getDay()];

      const snapshot = await DB.collection("member")
        .where("state", "in", TARGET_STATE)
        .where("target_date", "array-contains", range)
        .where("is_visible", "==", true)
        .get();

      if (snapshot.empty) {
        logger.log(`[${FUNCTION_NAME}] no data to process`);
        return;
      }

      const uidSet = snapshot.docs.map((doc) => doc.id);

      const promiseList = uidSet.map(async (uid) => {
        const ticketsnapshot = await DB.collection(
          "member_ticket",
        )
          .where("uid", "==", uid)
          .where("state", "==", "USE")
          .where("is_visible", "==", true)
          .get();

        if (ticketsnapshot.empty) {
          return { uid, validTicket: null };
        }
        const activeTicketDoc = ticketsnapshot.docs[0];
        const ticketData = activeTicketDoc.data();

        const isLastCount = ticketData.remain_count === 1;
        const isOnlyOneTicket =
          ticketsnapshot.docs.length === 1;
        const isLast = isLastCount || isOnlyOneTicket;

        return {
          uid,
          validTicket: {
            utid: activeTicketDoc.id,
            is_last: isLast,
          },
        };
      });

      const result = await Promise.all(promiseList);
      const validList = result.filter(
        (item) => item.validTicket !== null,
      );

      if (validList.length === 0) {
        logger.log(
          `[${FUNCTION_NAME}] target members exist, but none have valid (USE) tickets`,
        );
        return;
      }

      const batch = DB.batch();
      const now = Timestamp.now();

      validList.forEach(({ uid, validTicket }) => {
        const ref = DB.collection("checkin").doc();

        batch.create(ref, {
          uid,
          utid: validTicket.utid,
          mid: validTicket.mid,
          manager: validTicket.manager,
          is_manual: false,
          is_last: validTicket.is_last,
          state: "RESERVE",
          checkin_dt: null,
          is_visible: true,
          cdt: now,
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
