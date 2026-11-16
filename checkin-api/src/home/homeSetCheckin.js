const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
const { Timestamp } = require("firebase-admin/firestore");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const { updateCheckin } = require("../db/checkin");
const {
  createCheckinHistory,
} = require("../db/checkin_history");
const {
  updateMemberTicketRemainCount,
} = require("../db/member_ticket");

const FUNCTION_NAME = process.env.K_SERVICE;

module.exports = onCall(async ({ auth, data }) => {
  const reqId = auth?.uid;
  const result = {
    code: CODE.OK,
  };

  logger.info(`[${FUNCTION_NAME}] function started`, {
    reqId,
    param: data,
  });

  if (!reqId) {
    result.code = CODE.UNAUTHORIZED;
    result.message = MESSAGE[CODE.UNAUTHORIZED];

    logger.warn(
      `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
      {
        reqId,
      },
    );

    return result;
  }

  const schema = z.object({
    cid: z.string().min(1).max(50),
    uid: z.string().min(1).max(50),
    utid: z.string().min(1).max(50),
    mid: z.string().min(1).max(50),
    manager: z.string().min(1).max(50),
    action: z.enum(["CHECKIN", "CANCEL"]),
    weight: z.number(),
  });
  const parse = schema.safeParse(data);

  if (!parse.success) {
    result.code = CODE.BAD_REQUEST;
    result.message = MESSAGE[CODE.BAD_REQUEST];

    const issue = parse.error.issues[0];

    logger.warn(
      `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
      {
        uid: reqId,
        param: data,
        issue: `${issue.path.join(".")}: ${issue.message}`,
      },
    );

    return result;
  }

  try {
    const { cid, uid, utid, mid, manager, action, weight } =
      parse.data;

    const state = weight === 1 ? "CHECKIN" : "RESERVE";

    const dbResult = await updateCheckin(cid, state);

    if (!dbResult) {
      result.code = CODE.NOT_FOUND;
      result.message = MESSAGE[CODE.NOT_FOUND];

      logger.warn(
        `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
        {
          reqId,
          param: data,
        },
      );

      return result;
    }

    const [_, ticketResult] = await Promise.all([
      createCheckinHistory(
        cid,
        uid,
        utid,
        mid,
        manager,
        action,
        weight,
        Timestamp.now(),
      ),
      updateMemberTicketRemainCount(utid, -weight),
    ]);

    if (!ticketResult) {
      result.code = CODE.NOT_FOUND;
      result.message = MESSAGE[CODE.NOT_FOUND];

      logger.warn(
        `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
        {
          reqId,
          param: data,
        },
      );
    }

    logger.info(`[${FUNCTION_NAME}] request completed`, {
      reqId,
    });
  } catch (e) {
    result.code = CODE.INTERNAL_SERVER_ERROR;
    result.message = MESSAGE[CODE.INTERNAL_SERVER_ERROR];

    logger.error(
      `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
      {
        reqId,
        param: data,
        stack: e.stack,
      },
    );
  }

  return result;
});
