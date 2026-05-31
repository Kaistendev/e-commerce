const Redis = require('ioredis');
const config = require('../config');

const redis = new Redis(config.redis.url);

const PREFIX = config.redis.prefix;

function cacheKey(key) {
  return `${PREFIX}${key}`;
}

async function get(key) {
  try {
    const data = await redis.get(cacheKey(key));
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

async function set(key, value, ttlSeconds = 300) {
  try {
    await redis.set(cacheKey(key), JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // silently fail
  }
}

async function del(key) {
  try {
    await redis.del(cacheKey(key));
  } catch {
    // silently fail
  }
}

async function delPattern(pattern) {
  try {
    const keys = await redis.keys(cacheKey(pattern));
    if (keys.length > 0) await redis.del(keys);
  } catch {
    // silently fail
  }
}

module.exports = { redis, get, set, del, delPattern };
