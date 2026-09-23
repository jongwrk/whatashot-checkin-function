const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const { updateMember } = require("../db/member");

const FUNCTION_NAME = process.env.FUNCTION_NAME;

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
    name: z.string().min(1).max(50),
    phone: z
      .string()
      .regex(/^010-\d{3,4}-\d{4}$/)
      .transform((v) => v.replace(/-/g, "")),
    mid: z.string().min(1).max(50),
    gender: z.enum(["MALE", "FEMALE"]),
    memo: z.string().min(0).max(500),
    targetDayList: z.array(
      z.enum([
        "MON",
        "TUE",
        "WED",
        "THU",
        "FRI",
        "SAT",
        "SUN",
      ]),
    ),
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
    const {
      uid,
      name,
      phone,
      mid,
      gender,
      memo,
      targetDayList,
    } = parse.data;

    const dbResult = await updateMember(
      uid,
      name,
      phone,
      mid,
      gender,
      memo,
      targetDayList,
    );

    if (dbResult === null) {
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
