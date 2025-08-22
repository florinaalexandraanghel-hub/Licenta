// server.js - versiune de debug cu logging detaliat
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { verifyEmailConfig } from "./services/emailService.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

console.log('🚀 Starting server...');

// Încarcare rute cu try-catch pentru fiecare
try {
  console.log('📋 Loading auth routes...');
  const authRoutes = await import("./routes/authRoutes.js");
  app.use("/api/auth", authRoutes.default);
  console.log('✅ Auth routes loaded');
} catch (error) {
  console.error('❌ Error loading auth routes:', error);
}

try {
  console.log('📋 Loading locatii routes...');
  const locatiiRoutes = await import("./routes/locatiiRoutes.js");
  app.use("/api/locatii", locatiiRoutes.default);
  console.log('✅ Locatii routes loaded');
} catch (error) {
  console.error('❌ Error loading locatii routes:', error);
}

try {
  console.log('📋 Loading profil routes...');
  const profilRoutes = await import("./routes/profilRoutes.js");
  app.use("/api/profil", profilRoutes.default);
  console.log('✅ Profil routes loaded');
} catch (error) {
  console.error('❌ Error loading profil routes:', error);
}

try {
  console.log('📋 Loading trasee routes...');
  const traseeRoutes = await import("./routes/traseeRoutes.js");
  app.use("/api/trasee", traseeRoutes.default);
  console.log('✅ Trasee routes loaded');
} catch (error) {
  console.error('❌ Error loading trasee routes:', error);
}

try {
  console.log('📋 Loading votare routes...');
  const votareRoutes = await import("./routes/votareRoutes.js");
  app.use("/api/vot", votareRoutes.default);
  console.log('✅ Votare routes loaded');
} catch (error) {
  console.error('❌ Error loading votare routes:', error);
}


// Ruta de test
app.get("/", (req, res) => {
  res.json({ message: "Server funcționează!" });
});

// Error handling
app.use((err, req, res, next) => {
  console.error("❌ Eroare:", err);
  res.status(500).json({ message: "Eroare server" });
});

app.listen(PORT, () => {
  console.log(`✅ Server pornit pe portul ${PORT}`);
});

verifyEmailConfig();

export default app;