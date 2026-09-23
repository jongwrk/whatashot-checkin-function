const CODE = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

const MESSAGE = {
  [CODE.OK]: "ok",
  [CODE.BAD_REQUEST]: "invalid request format",
  [CODE.UNAUTHORIZED]: "authentication required",
  [CODE.FORBIDDEN]: "permission denied",
  [CODE.NOT_FOUND]: "resource not found",
  [CODE.CONFLICT]: "already exists",
  [CODE.INTERNAL_SERVER_ERROR]: "internal server error",
  [CODE.SERVICE_UNAVAILABLE]: "server maintenance",
};

module.exports = {
  CODE,
  MESSAGE,
};
