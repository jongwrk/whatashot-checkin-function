const {
  onDocumentCreated,
} = require("firebase-functions/firestore");
//
const { logger, DB } = require("../../init");
const { Timestamp } = require("firebase-admin/firestore");

const FUNCTION_NAME = process.env.K_SERVICE;

module.exports = onDocumentCreated(
  "member_ticket/{docId}",
  async (event) => {
    logger.log(`[${FUNCTION_NAME}] function started`);

    const snapshot = event.data;
    if (!snapshot) {
      logger.log(`[${FUNCTION_NAME}] no data to process`);
      return;
    }

    const docId = event.params.docId;
    const data = snapshot.data();
    const uid = data.uid;

    if (uid) {
      const ref = DB.collection("member").doc(uid);

      const doc = await ref.get();

      if (!doc.exists) {
        logger.log(
          `[${FUNCTION_NAME}] member document (${uid}) does not exist`,
        );
        return;
      }

      const data = doc.data();
      const state = data.state;

      if (state === "PEND") {
        await ref.update({
          state: "NEW",
          udt: Timestamp.now(),
        });

        logger.log(
          `[${FUNCTION_NAME}] document(${docId}) created -> user(${uid}) state changed to NEW`,
        );
      } else if (state === "WAIT") {
        await ref.update({
          state: "RENEW",
          udt: Timestamp.now(),
        });

        logger.log(
          `[${FUNCTION_NAME}] document(${docId}) created -> user(${uid}) state changed to RENEW`,
        );
      }
    }
  },
);
