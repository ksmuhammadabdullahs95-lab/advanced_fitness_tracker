const jwt = require("jsonwebtoken");

/**
 * Auth middleware:
 * - Accepts either:
 *   1) x-api-key header matching process.env.API_KEY
 *      and a x-user-id header to identify the user
 *   2) Authorization: Bearer <jwt> signed with process.env.JWT_SECRET
 *      with payload containing "sub" (user id) or "userId"
 *
 * Sets req.user = { id, method, isAdmin }
 */
module.exports = function auth(req, res, next) {
  const apiKey = req.header("x-api-key");
  const authHeader = req.header("authorization");

  if (apiKey && process.env.API_KEY && apiKey === process.env.API_KEY) {
    const userId = req.header("x-user-id");
    if (!userId) {
      return res.status(401).json({
        error: "Missing x-user-id header for API key authentication."
      });
    }
    req.user = {
      id: String(userId),
      method: "apiKey",
      isAdmin: req.header("x-admin") === "true"
    };
    return next();
  }

  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7);
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = {
        id: String(payload.sub || payload.userId),
        method: "jwt",
        isAdmin: Boolean(payload.isAdmin)
      };
      if (!req.user.id || req.user.id === "undefined") {
        return res.status(401).json({ error: "JWT missing sub/userId." });
      }
      return next();
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired JWT token." });
    }
  }

  return res.status(401).json({
    error: "Unauthorized. Provide x-api-key (and x-user-id) or Bearer JWT."
  });
};
