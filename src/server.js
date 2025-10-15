import express from "express";
import { callAPI } from "./apiCaller.js";
import nodemailer from "nodemailer";
import rateLimit from "express-rate-limit";

import {getFromCache,saveToCache,canReSearch} from "./service/search-history.js"
import { verifyRequest } from "./middleware/verify-request.js";
const port = 3000;


const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Giới hạn 100 request / 15 phút cho mỗi IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 1,
  message: { error: "Too many requests, please try again later." },
  standardHeaders: true, // gửi thông tin limit trong header
  legacyHeaders: false,  // tắt header X-RateLimit cũ
});

app.use("/verifyRequest", limiter);

app.use("/api", verifyRequest);


app.post("/api" , async (req, res) => {
  const { licensePlate, loaiXe } = req.body;

  console.log(`licenPlte : ${licensePlate} loaiXe :${loaiXe}`);

  if (!licensePlate || !loaiXe) {
     console.log(`licenPlte : ${licensePlate} loaiXe :${loaiXe}`);

    return res.status(400).json({ error: "License plate and vehicle type are required" });
  }

  const loaiXeNumber = Number(loaiXe);
  try {
    // Lấy từ cache
    const cachedData = await getFromCache(licensePlate, loaiXe);
    if (cachedData) { 
      console.log("Lấy từ cache");
      
      return res.status(200).json(cachedData);
    }

    // Nếu không có cache → gọi API
    const violations = await callAPI(licensePlate, loaiXeNumber);
    if (violations) {
      const result = {
        licensePlate,
        violations,
        vehicleType: loaiXe,
        lastSearchTime: new Date().toISOString(), // dùng ISO string
      };

      // Lưu cache
      await saveToCache(licensePlate, loaiXe, result);

      return res.json(result);
    } else {
      return res.status(404).json({ error: "No violations found" });
    }
  } catch (error) {
    console.error("API Error:", error);
    return res.status(500).json({ error: error.message });
  }
});


app.post("/api/re-search", async (req, res) => {
  const { licensePlate, loaiXe } = req.body;

  console.log(`licenPlte : ${licensePlate} loaiXe :${loaiXe}`);
  
  if (!licensePlate || !loaiXe) {

     console.log(`licenPlte : ${licensePlate} loaiXe :${loaiXe}`);

    return res.status(400).json({ error: "License plate and vehicle type are required" });
  }

  const loaiXeNumber = Number(loaiXe);

  try {
    // Check giới hạn re-search
    const allowed = await canReSearch(licensePlate);
    if (!allowed) {
      console.log("Quá giới hạn re-search, chỉ trả cache");
      const cachedData = await getFromCache(licensePlate, loaiXe);
      if (cachedData) {
             const result = {
                licensePlate,
                violations : cachedData.violations,
                vehicleType: loaiXe,
                lastSearchTime: new Date().toISOString(), // dùng ISO string
              };
      await saveToCache(licensePlate, loaiXe, result);


        return res.status(200).json({
          ...cachedData,
          lastSearchTime: new Date().toISOString(),
        });
      }
      return res.status(429).json({ error: "Đã vượt quá giới hạn refresh (2 lần/ngày)" });
    }

    // Nếu còn lượt → gọi API
    const violations = await callAPI(licensePlate, loaiXeNumber);

    if (violations) {
      const result = {
        licensePlate,
        violations,
        vehicleType: loaiXe,
        lastSearchTime: new Date().toISOString(),
      };

      await saveToCache(licensePlate, loaiXe, result);

      return res.json(result);
    } else {
      const cachedData = await getFromCache(licensePlate, loaiXe);
      if (cachedData) return res.status(200).json(cachedData);

      return res.status(404).json({ error: "No violations found" });
    }
  } catch (error) {
    console.error("API Error:", error);
    const cachedData = await getFromCache(licensePlate, loaiXe);
    if (cachedData) return res.status(200).json(cachedData);

    return res.status(500).json({ error: error.message });
  }
});





const transporter = nodemailer.createTransport({
  host: "smtpdm-ap-southeast-1.aliyun.com",
  port: 465,
  secure: true, // true = SSL
  auth: {
    user: "thongbaophatnguoi@devpull.top", // địa chỉ gửi
    pass: "grvqewgqjhgHY123",        // mật khẩu SMTP tạo trong DirectMail
  },
});
app.get("/send-mail", async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({ error: "email plate is required" });
  }

  try {
    const info = await transporter.sendMail({
    from: '"Thông báo Vi phạm" <thongbaophatnguoi@devpull.top>',
    to: email,
    subject: "Thông báo lỗi vi phạm",
    text: "Xe của bạn có vi phạm ngày 25/09/2025.",
    html: "<b>Xe của bạn có vi phạm ngày 25/09/2025.</b>",
  });

  console.log("Mail sent: %s", info.messageId);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
