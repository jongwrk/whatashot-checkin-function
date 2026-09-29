const {
  setGlobalOptions,
} = require("firebase-functions/v2");

setGlobalOptions({
  region: "asia-northeast1",
  memory: "512MiB",
  timeoutSeconds: 90,
  minInstances: 0,
  maxInstances: 10,
  concurrency: 80,
});

//
const managerGetList = require("./src/manager/managerGetList");
const managerAddManager = require("./src/manager/managerAddManager");
const managerSetState = require("./src/manager/managerSetState");
//
const ticketGetList = require("./src/ticket/ticketGetList");
const ticketAddTicket = require("./src/ticket/ticketAddTicket");
const ticketSetInfo = require("./src/ticket/ticketSetInfo");
const ticketDelInfo = require("./src/ticket/ticketDelInfo");

exports.managerGetList = managerGetList;
exports.managerAddManager = managerAddManager;
exports.managerSetState = managerSetState;
//
exports.ticketGetList = ticketGetList;
exports.ticketAddTicket = ticketAddTicket;
exports.ticketSetInfo = ticketSetInfo;
exports.ticketDelInfo = ticketDelInfo;
