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
const authAddSignup = require("./src/auth/authAddSignup");
const authGetMyInfo = require("./src/auth/authGetMyInfo");
//
const homeGetData = require("./src/home/homeGetData");
const homeAddCheckin = require("./src/home/homeAddCheckin");
const homeSetCheckin = require("./src/home/homeSetCheckin");
const homeSearchMemberList = require("./src/home/homeSearchMemberList");
const homeSearchCheckinableMemberList = require("./src/home/homeSearchCheckinableMemberList");
//
const memberAddMember = require("./src/member/memberAddMember");
const memberGetInfo = require("./src/member/memberGetInfo");
const memberSetInfo = require("./src/member/memberSetInfo");
const memberDelInfo = require("./src/member/memberDelInfo");
const memberAddTicket = require("./src/member/memberAddTicket");
const memberSetTicket = require("./src/member/memberSetTicket");
const memberDelTicket = require("./src/member/memberDelTicket");
const memberAddHistory = require("./src/member/memberAddHistory");
const memberSetHistory = require("./src/member/memberSetHistory");
const memberSearchMemberList = require("./src/member/memberSearchMemberList");
const memberGetTicketList = require("./src/member/memberGetTicketList");
const memberGetHistoryList = require("./src/member/memberGetHistoryList");

exports.authAddSignup = authAddSignup;
exports.authGetMyInfo = authGetMyInfo;
//
exports.homeGetData = homeGetData;
exports.homeAddCheckin = homeAddCheckin;
exports.homeSetCheckin = homeSetCheckin;
exports.homeSearchMemberList = homeSearchMemberList;
exports.homeSearchCheckinableMemberList =
  homeSearchCheckinableMemberList;
//
exports.memberAddMember = memberAddMember;
exports.memberGetInfo = memberGetInfo;
exports.memberSetInfo = memberSetInfo;
exports.memberDelInfo = memberDelInfo;
exports.memberAddTicket = memberAddTicket;
exports.memberSetTicket = memberSetTicket;
exports.memberDelTicket = memberDelTicket;
exports.memberAddHistory = memberAddHistory;
exports.memberSetHistory = memberSetHistory;
exports.memberSearchMemberList = memberSearchMemberList;
exports.memberGetTicketList = memberGetTicketList;
exports.memberGetHistoryList = memberGetHistoryList;
