import express from "express";
import Data from "./Models/schama.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ message: "Email is required" });

    const exists = await Data.exists({ email });
    return res.json({ exists: !!exists });
  } catch (err) {
    return res.status(500).json({ message: "Failed to check email" });
  }
});

export default router;
