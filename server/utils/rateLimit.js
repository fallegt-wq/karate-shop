// server/utils/rateLimit.js
// Einföld hraðatakmörkun í minni, án nýrra pakka.
//
// Þetta ver opnar leiðir sem stofna gögn eða kosta peninga gegn því að sami
// aðili sendi mörg köll í röð. Talningin er í minni þjónustunnar, svo hún
// núllstillist við endurræsingu og telur sér hvert eintak ef þjónustan er
// keyrð í fleiri en einu. Það dugar fyrir þá umferð sem hér um ræðir.

const buckets = new Map();

function clientKey(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "")
    .split(",")[0]
    .trim();

  return forwarded || req.ip || req.socket?.remoteAddress || "unknown";
}

function sweep(now) {
  for (const [key, hits] of buckets) {
    if (!hits.length || hits[hits.length - 1] < now - 3600000) {
      buckets.delete(key);
    }
  }
}

/**
 * Skilar middleware sem hleypir í gegn að hámarki `max` köllum á
 * `windowMs` millisekúndum frá sama aðila.
 */
export function rateLimit({ windowMs = 60000, max = 10, message } = {}) {
  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    const key = `${req.method} ${req.baseUrl || ""}${req.path}|${clientKey(req)}`;

    if (buckets.size > 5000) sweep(now);

    const hits = (buckets.get(key) || []).filter((t) => t > now - windowMs);

    if (hits.length >= max) {
      const retryAfter = Math.ceil((hits[0] + windowMs - now) / 1000);
      res.set("Retry-After", String(Math.max(retryAfter, 1)));

      return res.status(429).json({
        error: "TOO_MANY_REQUESTS",
        message: message || "Of margar beiðnir. Reyndu aftur eftir augnablik.",
      });
    }

    hits.push(now);
    buckets.set(key, hits);
    next();
  };
}

export function _resetRateLimitForTests() {
  buckets.clear();
}
