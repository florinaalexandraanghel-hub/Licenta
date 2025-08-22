// ===== routes/profilRoutes.js CORECTAT =====
import express from 'express';
import jwt from 'jsonwebtoken';
import {
  getLocatiiDinTrasee,
  marcheazaLocatieVizitata,
  uploadFotografie,
  verificaDate,
  getLocuriVizitate,
  getRecomandari,
  uploadAvatar,
  getProfile,
  genereazaDescriereAI,
  locationController,
  salveazaRatingLocatie,
  debugRecomandari
} from '../controllers/profilController.js';

const router = express.Router();

// ===== MIDDLEWARE DE AUTENTIFICARE =====
// ===== MIDDLEWARE DE AUTENTIFICARE CORECTATĂ =====
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.error("❌ Nu s-a găsit token-ul de autentificare");
    return res.status(401).json({ message: 'Token lipsă' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'secret_key', (err, decoded) => {
    if (err) {
      console.error("❌ Token invalid:", err.message);
      return res.status(403).json({ message: 'Token invalid' });
    }

    console.log("✅ Token decodat:", {
      email: decoded.email,
      id_utilizator: decoded.id_utilizator,
      userId: decoded.userId,
      id: decoded.id
    });

    // ===== SETEAZĂ TOATE VARIANTELE PENTRU COMPATIBILITATE =====
    req.userEmail = decoded.email;
    req.userId = decoded.id_utilizator || decoded.userId || decoded.id;
    
    // ✅ ADAUGĂ PENTRU CONSISTENȚĂ CU locationController
    req.user = {
      email: decoded.email,
      id_utilizator: req.userId
    };

    console.log(`🔐 Autentificat: email=${req.userEmail}, userId=${req.userId}`);

    if (!req.userId) {
      console.error("❌ Nu s-a găsit userId în token:", decoded);
      return res.status(400).json({
        message: 'Token nu conține ID utilizator valid'
      });
    }

    next();
  });
};

// APLICĂ middleware-ul la TOATE rutele
router.use(authenticateToken);

// ===== RUTELE =====

// Rute pentru trasee și locații
router.get('/trasee-locatii', getLocatiiDinTrasee);
router.post('/marcheaza-vizitat', marcheazaLocatieVizitata);
router.post('/upload-fotografie', uploadFotografie);
router.post('/salveaza-rating', salveazaRatingLocatie);


// Rute pentru locuri vizitate și recomandări
router.get('/locuri', getLocuriVizitate);
router.get('/recomandari', getRecomandari);

// Rută pentru debugging
router.get('/verifica-date', verificaDate);

// ===== RUTELE PENTRU AVATAR - CORECTAT =====
// NU mai adaugi authenticateToken pentru că deja e aplicat la toate rutele
router.post('/upload-avatar', uploadAvatar);  // ✅ Corectat: /upload-avatar în loc de /profil/upload-avatar
router.get('/profile', getProfile);           // ✅ Corectat: /profile în loc de /profil/profile

//Rute pentru descriere AI
router.post('/genereaza-descriere', genereazaDescriereAI)
//Locatie
router.post('/adauga-locatie-manuala', locationController.adaugaLocatieManuala);

// RUTELE LIPSĂ:
router.get('/regiuni', locationController.getRegiuni);
router.get('/judete', locationController.getJudete);
router.get('/localitati', locationController.getLocalitati);
router.get('/obiective', locationController.getObiective);

//pt recomandari sa vad ce au:
// Adaugă aceste rute:
router.get('/debug-recomandari', authenticateToken, debugRecomandari);

// Ruta existentă actualizată:
router.get('/recomandari', authenticateToken, getRecomandari);

export default router;