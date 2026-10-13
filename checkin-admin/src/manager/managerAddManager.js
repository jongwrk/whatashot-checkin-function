const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
const crypto = require("crypto");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger, AUTH } = require("../init");
const { createManager } = require("../db/manager");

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
    name: z.string().min(1).max(50),
    phone: z
      .string()
      .regex(/^010-\d{3,4}-\d{4}$/)
      .transform((v) => v.replace(/-/g, "")),
    email: z.email(),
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

  let newMid = null;

  try {
    const { name, phone, email, gender } = parse.data;
    const password = _genRandomPassword();
    const formattedPhone = `+82${phone.slice(1)}`;

    const manager = await AUTH.createUser({
      email,
      password,
      displayName: name,
      phoneNumber: formattedPhone,
    });

    newMid = manager.uid;

    await createManager(
      manager.uid,
      name,
      phone,
      gender,
      email,
    );

    result.tempPassword = password;

    logger.info(`[${FUNCTION_NAME}] request completed`, {
      reqId,
    });
  } catch (e) {
    if (newMid) {
      logger.error(
        `[${FUNCTION_NAME}] failed to create new manager in database`,
      );
      await AUTH.deleteUser(newMid);

      logger.error(
        `[${FUNCTION_NAME}] rollback succeed ${newMid}`,
      );
    }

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

function _genRandomPassword() {
  const LENGTH = 12;
  const char =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  const randomByte = crypto.randomBytes(LENGTH);

  let password = "";
  for (let i = 0; i < LENGTH; i++) {
    password += char[randomByte[i] % char.length];
  }

  return password;
}
