import crypto from "crypto";

const API_KEY = "hehehehehehehehe-hungcy1502@gmail.com-contact-me-now";      // nhúng vào app
const SECRET_KEY = "hhuhuhuhuhuhuhuhuhuhuhuhuhuhuhuhuhu:((((((((-awwww";   // chỉ server biết

export function verifyRequest(req, res, next) {
  const apiKey = req.headers["x-api-key"];
  const signature = req.headers["x-signature"];

  if (!apiKey || !signature) {
    return res.status(401).json({ error: "Missing headers" });
  }

  if (apiKey !== API_KEY) {
    return res.status(403).json({ error: "Invalid API key" });
  }

  // Tạo lại chữ ký từ body
  const bodyString = JSON.stringify(req.body || {});
  console.log(req.body);
  
const expectedSignature = crypto
  .createHash("sha256")
  .update(bodyString + SECRET_KEY)
  .digest("hex");



  if (signature !== expectedSignature) {
    return res.status(403).json({ error: "Invalid signature" });
  }

  console.log("xac thuc thanh cong")

  next();
}
