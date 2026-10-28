const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
const { Timestamp } = require("firebase-admin/firestore");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const { readTicket } = require("../db/ticket");
const { readTicketPrice } = require("../db/ticket_price");
const {
  updateMemberTicket,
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
    utid: z.string().min(1).max(50),
    tid: z.string().min(1).max(50),
    mid: z.string().min(1).max(50),
    manager: z.string().min(1).max(50),
    startDt: z.iso.datetime(),
    endDt: z.iso.datetime(),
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
    const { utid, tid, mid, manager, startDt, endDt } =
      parse.data;

    const dbTicket = await readTicket(tid);

    if (!dbTicket) {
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

    const ticket = { ...dbTicket };

    const dbTicketPrice = await readTicketPrice(tid);
    dbTicketPrice.price_list.forEach((dbtp) => {
      if (dbtp.mid === mid) {
        ticket.price = dbtp.price;
        return;
      }
    });

    const dbResult = await updateMemberTicket(
      utid,
      ticket,
      mid,
      manager,
      Timestamp.fromDate(new Date(startDt)),
      Timestamp.fromDate(new Date(endDt)),
    );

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
