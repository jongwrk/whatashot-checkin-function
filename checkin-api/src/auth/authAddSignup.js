const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const {
  readMemberExistByPhone,
  createMember,
} = require("../db/member");

const FUNCTION_NAME = process.env.FUNCTION_NAME;

module.exports = onCall(async ({ data }) => {
  const reqId = "ANONYMOUS, the QR user";
  const result = {
    code: CODE.OK,
  };

  logger.info(`[${FUNCTION_NAME}] function started`, {
    reqId,
    param: data,
  });

  const schema = z.object({
    name: z.string().min(1).max(50),
    phone: z
      .string()
      .regex(/^010-\d{3,4}-\d{4}$/)
      .transform((v) => v.replace(/-/g, "")),
    gender: z.enum(["MALE", "FEMALE"]),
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
    const { name, phone, gender } = parse.data;

    const dbMember = await readMemberExistByPhone(phone);

    if (dbMember) {
      result.code = CODE.CONFLICT;
      result.message = MESSAGE[CODE.CONFLICT];

      logger.warn(
        `[${FUNCTION_NAME}] ${result.code} - ${result.message}`,
        {
          reqId,
          param: data,
        },
      );

      return result;
    }

    await createMember(name, phone, null, gender, "", []);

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
