import express from "express";
import {
  getComparatie,
  procesareVot,  // ✅ Importă funcția corectă pentru POST
  getStatistici,
  getTopFotografii,
  testFotografieLuna
} from "../controllers/votareController.js";
import { authenticateWithEmailSupport } from "../middleware/authMiddleware.js";

const router = express.Router();

// ✅ GET /api/vot/comparatie - Obține o comparație (cu sau fără id_locatie)
router.get("/comparatie", authenticateWithEmailSupport, getComparatie);

// ✅ POST /api/vot/voteaza - Votează o fotografie (autentificare necesară)
router.post("/voteaza", authenticateWithEmailSupport, procesareVot);

// Statistici generale
router.get("/statistici", getStatistici);

// Top fotografii
router.get("/top", getTopFotografii);

//TESTARE
router.get('/test-poza-lunii', testFotografieLuna);

export default router;