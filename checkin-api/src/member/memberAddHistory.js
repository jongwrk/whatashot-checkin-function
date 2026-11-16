const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const {
  createCheckinHistory,
} = require("../db/checkin_history");
const {
  updateMemberTicketRemainCount,
  readMemberTicket,
} = require("../db/member_ticket");
const { Timestamp } = require("firebase-admin/firestore");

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
    uid: z.string().min(1).max(50),
    utid: z.string().min(1).max(50),
    mid: z.string().min(1).max(50),
    manager: z.string().min(1).max(50),
    checkinDate: z.iso.datetime(),
  });
  const parse = schema.safeParse(data);

  if (!parse.success) {
    result.code = CODE.BAD_REQUEST;
    result.message = MESSAGE[CODE.BAD_REQUEST];

    const issue = parse.error.issues[0];

    logger.warn(
      `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
      {
        reqId,
        param: data,
        issue: `${issue.path.join(".")}: ${issue.message}`,
      },
    );

    return result;
  }

  try {
    const { uid, utid, mid, manager, checkinDate } =
      parse.data;

    const [_, dbMemberTicket] = await Promise.all([
      createCheckinHistory(
        uid,
        utid,
        mid,
        manager,
        true,
        "CHECKIN",
        1,
        Timestamp.fromDate(new Date(checkinDate)),
      ),
      readMemberTicket(utid),
    ]);

    if (!dbMemberTicket) {
      logger.warn(
        `[${FUNCTION_NAME}] function succeed, but member_ticket is not found`,
        {
          reqId,
          param: data,
        },
      );
    } else if (
      dbMemberTicket.state !== "USE" ||
      dbMemberTicket.remain_count <= 0
    ) {
      logger.warn(
        `[${FUNCTION_NAME}] function succeed, but member_ticket is not usable (state: ${dbMemberTicket.state}, remain_count: ${dbMemberTicket.remain_count})`,
        {
          reqId,
          param: data,
        },
      );
    } else {
      const dbResult = await updateMemberTicketRemainCount(
        utid,
        -1,
      );

      if (!dbResult) {
        logger.warn(
          `[${FUNCTION_NAME}] function succeed, but member_ticket update is failed`,
          {
            reqId,
            param: data,
          },
        );
      }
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
