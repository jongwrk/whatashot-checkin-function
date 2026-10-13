const { onCall } = require("firebase-functions/v2/https");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const { readTodayCheckinList } = require("../db/checkin");
const { readMemberList } = require("../db/member");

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

  try {
    const dbCheckinList = await readTodayCheckinList();

    const uidList = dbCheckinList.map(
      (checkin) => checkin.uid,
    );

    const dbMemberList = await readMemberList(uidList);

    const checkinList = dbCheckinList
      .map((checkin) => {
        const member = dbMemberList.find(
          (dbMember) => dbMember.id === checkin.uid,
        );

        if (!member) {
          return null;
        }

        return {
          ...member,
          ...checkin,
        };
      })
      .filter(Boolean);

    const lastMemberList = dbMemberList.filter(
      (member) => member.is_last,
    );

    result.todayCheckinList = checkinList;
    result.todayLastMemberList = lastMemberList;

    logger.info(`[${FUNCTION_NAME}] request completed`, {
      reqId,
    });
  } catch (error) {
    result.code = error.code || CODE.INTERNAL_SERVER_ERROR;
    result.message =
      error.message || MESSAGE[CODE.INTERNAL_SERVER_ERROR];

    logger.error(
      `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
      {
        reqId,
        stack: error.stack,
      },
    );
  }

  return result;
});
