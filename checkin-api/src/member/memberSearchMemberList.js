const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const {
  searchMemberTicketByUidList,
} = require("../db/member_ticket");
const {
  searchMemberListByName,
  readMemberCount,
} = require("../db/member");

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
    name: z.string().min(1).max(50).nullable(),
    state: z.enum([
      "ALL",
      "PEND",
      "NEW",
      "RENEW",
      "WAIT",
      "EXIT",
    ]),
    mid: z.string().min(1).max(50),
    format: z.enum(["ALL", "REGULAR", "COUPON"]),
    lesson: z.enum(["ALL", "GROUP", "PRIVATE"]),
    lastId: z.string().min(1).max(50).nullable(),
    direction: z.enum(["NEXT", "PREV"]),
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
        issue: `${issue.path.join(".")}: ${issue.message}`,
      },
    );

    return result;
  }

  try {
    const {
      name,
      state,
      mid,
      lastId,
      direction,
      format,
      lesson,
    } = parse.data;

    const dbMemberCount = await readMemberCount();
    result.count = dbMemberCount;

    if (dbMemberCount === 0) {
      return result;
    }

    const dbSearchResult = await searchMemberListByName(
      name,
      state,
      mid,
      lastId,
      direction,
    );

    result.searchCount = dbSearchResult.count;

    if (dbSearchResult.count === 0) {
      return result;
    }

    if (dbSearchResult.dataList.length === 0) {
      result.memberList = [];
    } else {
      const uidList = dbSearchResult.dataList.map(
        (member) => member.id,
      );

      const dbMemberTicketList =
        await searchMemberTicketByUidList(
          uidList,
          format,
          lesson,
        );

      result.memberList = dbSearchResult.dataList.map(
        (member) => {
          const memberTicket = dbMemberTicketList.find(
            (dbMemberTicket) =>
              member.id === dbMemberTicket.uid,
          );

          return {
            ...member,
            ticket: memberTicket ?? null,
          };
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
