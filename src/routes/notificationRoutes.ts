import express from "express";
import {
  getNotifications,
  readNotification,
  readAllNotifications,
} from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";
import { validateMongoIdParam } from "../middleware/validation.js";

const router = express.Router();

router.use(protect);

router.get("/", getNotifications);
router.patch("/read-all", readAllNotifications);
router.patch("/:id/read", ...validateMongoIdParam("id"), readNotification);

export default router;
