
import express from "express";
const router = express.Router();
import {googlelogin,googleCallback} from "../controllers/googleController.js"



router.get("/google",googlelogin)
router.get("/google/callback",googleCallback)

export default router;