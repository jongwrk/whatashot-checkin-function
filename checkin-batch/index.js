const {
  setGlobalOptions,
} = require("firebase-functions/v2");

setGlobalOptions({
  region: "asia-northeast1",
  memory: "2GiB",
  timeoutSeconds: 300,
  minInstances: 0,
  maxInstances: 10,
  concurrency: 80,
});

const onScheduleMemberExit = require("./src/scheduler/onScheduleMemberExit");
const onScheduleMemberTicketExpire = require("./src/scheduler/onScheduleMemberTicketExpire");
const onScheduleTodayCheckinList = require("./src/scheduler/onScheduleTodayCheckinList");
//
const onCreateMemberTicket = require("./src/trigger/onCreateMemberTicket");
const onUpdateMemberTicket = require("./src/trigger/onUpdateMemberTicket");

exports.onScheduleMemberExit = onScheduleMemberExit;
exports.onScheduleMemberTicketExpire =
  onScheduleMemberTicketExpire;
exports.onScheduleTodayCheckinList =
  onScheduleTodayCheckinList;

exports.onCreateMemberTicket = onCreateMemberTicket;
exports.onUpdateMemberTicket = onUpdateMemberTicket;
