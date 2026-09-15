const { onCall } = require("firebase-functions/v2/https");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const { readManagerList } = require("../db/manager");

const FUNCTION_NAME = process.env.FUNCTION_NAME;

module.exports = onCall(async ({ auth, data }) => {
  const uid = auth?.uid;
  const result = {
    code: CODE.OK,
  };

  logger.info(`[${FUNCTION_NAME}] function started`, {
    uid,
    param: data,
  });

  if (!uid) {
    result.code = CODE.UNAUTHORIZED;
    result.message = MESSAGE[CODE.UNAUTHORIZED];

    logger.warn(
      `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
      {
        uid,
      },
    );

    return result;
  }

  try {
    const dbManagerList = await readManagerList();

    result.managerList = dbManagerList;

    logger.info(`[${FUNCTION_NAME}] request completed`, {
      uid,
    });
  } catch (e) {
    result.code = CODE.INTERNAL_SERVER_ERROR;
    result.message = MESSAGE[CODE.INTERNAL_SERVER_ERROR];

    logger.error(
      `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
      {
        uid,
        stack: e.stack,
      },
    );
  }

  return result;
});
