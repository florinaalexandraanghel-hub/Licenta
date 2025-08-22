// traseeRoutes.js - TEST FĂRĂ MIDDLEWARE
import express from "express";
import { genereazaTraseu, salveazaTraseu } from "../controllers/traseeController.js";
import { authenticateWithEmailSupport } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authenticateWithEmailSupport);

router.post("/traseu", genereazaTraseu);
router.post("/salveaza-traseu", salveazaTraseu);


export default router;