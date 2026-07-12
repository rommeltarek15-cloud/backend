import express from "express";
import {
  getDashboard,
  submitQuestionnaire,
  getPlan,
  getFoods,
  requestProfileUpdate,
  completeTutorial,
  uploadImage,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import { userOnly } from "../middleware/role.js";
import { validateQuestionnaire } from "../middleware/validation.js";
import { uploadReceipt } from "../config/multer.js";

const router = express.Router();

router.use(protect, userOnly);

router.get("/dashboard", getDashboard);
router.post("/questionnaire", validateQuestionnaire, submitQuestionnaire);
router.post("/profile-update-request", requestProfileUpdate);
router.post("/upload-image", uploadReceipt.single("image"), uploadImage);
router.get("/plan", getPlan);
router.get("/foods", getFoods);
router.post("/tutorial-complete", completeTutorial);

export default router;
