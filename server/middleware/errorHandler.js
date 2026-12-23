class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function notFoundApiHandler(req, res) {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body." });
  }

  if (err && typeof err.message === "string" && err.message.includes("UNIQUE constraint failed")) {
    return res.status(409).json({ error: "A record with that unique value already exists." });
  }

  console.error("[server error]", err);
  return res.status(500).json({ error: "Something went wrong on the server." });
}

module.exports = {
  HttpError,
  notFoundApiHandler,
  errorHandler,
};
