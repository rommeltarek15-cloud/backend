import express from "express";
import {
  uploadReceipt,
  getStatus,
  validateCouponCode,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/auth.js";
import { userOnly } from "../middleware/role.js";
import { uploadReceipt as receiptUpload } from "../config/multer.js";

const router = express.Router();

router.use(protect, userOnly);

router.post("/upload", receiptUpload.single("receipt"), uploadReceipt);
router.post("/validate-coupon", validateCouponCode);
router.get("/status", getStatus);

export default router;
