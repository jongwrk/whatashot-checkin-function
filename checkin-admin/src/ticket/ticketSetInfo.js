const { onCall } = require("firebase-functions/v2/https");
const { z } = require("zod");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const {
  updateTicket,
  createTicket,
  readTicketExistById,
  deleteTicket,
  restoreTicket,
} = require("../db/ticket");
const {
  updateTicketPrice,
  createTicketPrice,
  deleteTicketPrice,
  restoreTicketPrice,
} = require("../db/ticket_price");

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
    id: z.string().min(1).max(50),
    format: z.enum(["REGULAR", "COUPON"]),
    lesson: z.enum(["PRIVATE", "GROUP"]),
    price: z.number(),
    weeklyCount: z.number(),
    monthlyCount: z.number(),
    totalCount: z.number(),
    duration: z.number(),
    priceList: z.array(
      z.object({
        mid: z.string().min(1).max(50),
        name: z.string().min(1).max(50),
        price: z.number(),
      }),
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
      id,
      format,
      lesson,
      price,
      weeklyCount,
      monthlyCount,
      totalCount,
      duration,
      priceList,
    } = parse.data;

    const docId = `${format === "REGULAR" ? "REG" : "CPN"}_${lesson === "GROUP" ? "GRP" : "PRI"}_WEEK${weeklyCount}_MONTH${monthlyCount}_TOTAL${totalCount}_DAY${duration}`;

    if (docId === id) {
      const [dbTicketResult, dbTicketPriceResult] =
        await Promise.all([
          updateTicket(
            id,
            format,
            lesson,
            price,
            weeklyCount,
            monthlyCount,
            totalCount,
            duration,
          ),
          updateTicketPrice(id, priceList),
        ]);

      if (!dbTicketResult || !dbTicketPriceResult) {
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
    } else {
      const isExist = await readTicketExistById(docId);

      if (isExist === null) {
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

      const promiseList = [
        deleteTicket(id),
        deleteTicketPrice(id),
      ];

      logger.info(
        `[${FUNCTION_NAME}] document ID is change, ${id} to ${docId}. invisible old document`,
        {
          reqId,
          param: data,
        },
      );

      if (isExist) {
        logger.info(
          `[${FUNCTION_NAME}] restore process running: ${docId}`,
          {
            reqId,
            param: data,
          },
        );

        promiseList.push(
          restoreTicket(
            docId,
            format,
            lesson,
            price,
            weeklyCount,
            monthlyCount,
            totalCount,
            duration,
          ),
          restoreTicketPrice(docId, priceList),
        );
      } else {
        logger.info(
          `[${FUNCTION_NAME}] create new document: ${docId} `,
          {
            reqId,
            param: data,
          },
        );

        promiseList.push(
          createTicket(
            format,
            lesson,
            price,
            weeklyCount,
            monthlyCount,
            totalCount,
            duration,
          ),
          createTicketPrice(docId, priceList),
        );
      }

      await Promise.all(promiseList);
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
