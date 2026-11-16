const {
  onDocumentUpdated,
} = require("firebase-functions/firestore");
//
const { logger, DB } = require("../../init");
const { Timestamp } = require("firebase-admin/firestore");

const FUNCTION_NAME = process.env.K_SERVICE;

module.exports = onDocumentUpdated(
  "member_ticket/{docId}",
  async (event) => {
    logger.log(`[${FUNCTION_NAME}] function started`);

    const snapshot = event.data;
    if (!snapshot) {
      logger.log(`[${FUNCTION_NAME}] no data to process`);
      return;
    }

    const docId = event.params.docId;
    const before = snapshot.before.data();
    const after = snapshot.after.data();
    const docRef = snapshot.after.ref;

    let isStateChanged = false;

    if (before.remain_count !== after.remain_count) {
      if (
        after.remain_count === 0 &&
        after.state !== "CLOSE"
      ) {
        await docRef.update({
          state: "CLOSE",
          udt: Timestamp.now(),
        });

        logger.log(
          `[${FUNCTION_NAME}] document: ${docId}, state change to CLOSE`,
        );

        isStateChanged = true;
      }
    }

    if (before.state !== after.state || isStateChanged) {
      if (
        after.state === "CLOSE" ||
        after.state === "EXPIRE"
      ) {
        const countshot = await DB.collection(
          "member_ticket",
        )
          .where("uid", "==", after.uid)
          .where("is_visible", "==", true)
          .where("state", "==", "USE")
          .count()
          .get();

        const count = countshot.data().count;

        if (count === 0) {
          await DB.collection("member")
            .doc(after.uid)
            .update({
              state: "WAIT",
              udt: Timestamp.now(),
            });

          logger.log(
            `[${FUNCTION_NAME}] user(${after.uid}) state change to WAIT`,
          );
        }
      }
    }

    logger.log(
      `[${FUNCTION_NAME}] trigger change completed`,
    );
  },
);
