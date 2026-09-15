const { onCall } = require("firebase-functions/v2/https");
//
const { CODE, MESSAGE } = require("../common/rule");
const { logger } = require("../init");
const { readTicketList } = require("../db/ticket");
const {
  readTicketPriceList,
} = require("../db/ticket_price");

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
    const [dbTicketList, dbTicketPriceList] =
      await Promise.all([
        readTicketList(),
        readTicketPriceList(),
      ]);

    const ticketList = _genTicketList(
      dbTicketList,
      dbTicketPriceList,
    );

    result.ticket_list = ticketList;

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
        param: data,
        stack: e.stack,
      },
    );
  }

  return result;
});

function _genTicketList(dbTicketList, dbTicketPriceList) {
  const ticketList = dbTicketList.map((dbTicket) => {
    const ticketPrice = dbTicketPriceList.find(
      (dbTicketPrice) => dbTicketPrice.id === dbTicket.id,
    );

    const ticket = {
      ...dbTicket,
      price_list: ticketPrice?.price_list
        ? [...ticketPrice.price_list]
        : [],
    };

    return ticket;
  });

  return ticketList;
}
