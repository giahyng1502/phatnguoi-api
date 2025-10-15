import { redis } from "../config/redis.js";


  export const getFromCache = async (licensePlate, vehicleType) => {
    const key = `violations:${licensePlate}:${vehicleType}`;
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  export const saveToCache = async (licensePlate, vehicleType, data,ttl = 60 * 60 * 4) => {
    const key = `violations:${licensePlate}:${vehicleType}`;
    await redis.set(key, JSON.stringify(data), "EX", ttl);
  }

  export const canReSearch = async (licensePlate) => {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  
  const key = `reSearchCount:${licensePlate}:${today}`;

  const count = await redis.get(key);

  if (count && Number(count) >= 2) {
    return false; // đã vượt giới hạn
  }

  // tăng count lên 1
  await redis.incr(key);

  // nếu key mới tạo → set TTL = 24h
  if (!count) {
    await redis.expire(key, 60 * 60 * 8);
  }

  return true;
}
