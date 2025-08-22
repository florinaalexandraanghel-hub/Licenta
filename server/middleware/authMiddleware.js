// authMiddleware.js - VERSIUNE CORECTATĂ fără import dinamic
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import db from "../config/database.js"; // Import direct, nu dinamic

dotenv.config();

export const authenticateWithEmailSupport = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('❌ Token lipsă din header');
    return res.status(401).json({ message: "Token de acces necesar" });
  }

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) {
      console.log('❌ Token invalid sau expirat:', err.message);
      return res.status(403).json({ message: "Token invalid sau expirat" });
    }
    
    req.userId = decoded.id;
    
    // Dacă email-ul există în token, îl folosim direct
    if (decoded.email) {
      req.userEmail = decoded.email;
      console.log('✅ Email preluat din token:', decoded.email);
      return next();
    }
    
    // Dacă nu, îl căutăm în baza de date
    console.log('⚠️ Email lipsă din token, căutăm în baza de date...');
    try {
      db.query("SELECT email FROM utilizatori WHERE id_utilizator = ?", [decoded.id], (err, results) => {
        if (err) {
          console.error("Eroare la obținerea emailului:", err);
          return res.status(500).json({ message: "Eroare la obținerea datelor utilizatorului" });
        }
        
        if (results.length === 0) {
          return res.status(404).json({ message: "Utilizatorul nu a fost găsit" });
        }
        
        req.userEmail = results[0].email;
        console.log('✅ Email preluat din baza de date:', req.userEmail);
        next();
      });
    } catch (error) {
      console.error("Eroare la încărcarea bazei de date:", error);
      return res.status(500).json({ message: "Eroare la baza de date" });
    }
  });
};

// Middleware alternativ cu Promise pentru callback hell
export const authenticateWithEmailSupportPromise = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('❌ Token lipsă din header');
    return res.status(401).json({ message: "Token de acces necesar" });
  }

  try {
    // Promisify jwt.verify
    const decoded = await new Promise((resolve, reject) => {
      jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) reject(err);
        else resolve(decoded);
      });
    });

    req.userId = decoded.id;
    
    // Dacă email-ul există în token
    if (decoded.email) {
      req.userEmail = decoded.email;
      console.log('✅ Email preluat din token:', decoded.email);
      return next();
    }
    
    // Căutăm email-ul în baza de date cu Promise
    console.log('⚠️ Email lipsă din token, căutăm în baza de date...');
    
    const results = await new Promise((resolve, reject) => {
      db.query("SELECT email FROM utilizatori WHERE id_utilizator = ?", [decoded.id], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Utilizatorul nu a fost găsit" });
    }
    
    req.userEmail = results[0].email;
    console.log('✅ Email preluat din baza de date:', req.userEmail);
    next();

  } catch (error) {
    console.error("Eroare la autentificare:", error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({ message: "Token invalid" });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(403).json({ message: "Token expirat" });
    }
    return res.status(500).json({ message: "Eroare la autentificare" });
  }
};