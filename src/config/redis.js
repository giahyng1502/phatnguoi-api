import Redis from "ioredis";

// kết nối tới Redis local (127.0.0.1:6379)
export const redis = new Redis({
  host: "127.0.0.1",
  port: 6379
});
