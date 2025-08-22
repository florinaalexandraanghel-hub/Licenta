import express from "express";
import { getRegiuni, getTipuriObiective } from "../controllers/locatiiController.js";

const router = express.Router();

router.get("/regiuni", getRegiuni);
router.get("/tipuri-obiective", getTipuriObiective);

export default router;