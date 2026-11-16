const { onCall } = require("firebase-functions/v2/https");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const { readTodayCheckinList } = require("../db/checkin");
const { readMember } = require("../db/member");
const { readMemberTicket } = require("../db/member_ticket");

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

    const todayCheckinList = [];
    const todayLastMemberList = [];

    for (const checkin of dbCheckinList) {
      if (checkin.is_last) {
        todayLastMemberList.push({
          id: checkin.uid,
          name: checkin.name,
        });
      }

      const [dbMember, dbMemberTicket] = await Promise.all([
        readMember(checkin.uid),
        readMemberTicket(checkin.utid),
      ]);

      if (!dbMember || !dbMemberTicket) {
        continue;
      }

      const todayCheckin = {
        id: checkin.id,
        state: checkin.state,
        uid: dbMember.id,
        name: dbMember.name,
        gender: dbMember.gender,
        phone: dbMember.phone,
        mid: dbMember.mid,
        utid: dbMemberTicket.id,
        lesson: dbMemberTicket.lesson,
        format: dbMemberTicket.format,
        weeklyCount: dbMemberTicket.weekly_count,
        monthlyCount: dbMemberTicket.monthly_count,
        totalCount: dbMemberTicket.total_count,
        startDt: dbMemberTicket.start_dt,
        endDt: dbMemberTicket.end_dt,
        remainCount: dbMemberTicket.remain_count,
      };

      todayCheckinList.push(todayCheckin);
    }

    result.todayCheckinList = todayCheckinList;
    result.todayLastMemberList = todayLastMemberList;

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
