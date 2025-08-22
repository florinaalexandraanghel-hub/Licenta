import db from "../config/database.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import crypto from "crypto";
import { sendEmail } from "../services/emailService.js"; // Importă funcția sendEmail

dotenv.config();

// Înregistrare utilizator
export const registerUser = (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  db.query("SELECT * FROM utilizatori WHERE email = ?", [email], async (err, results) => {
    if (err) {
      console.error("Eroare la verificarea email-ului:", err);
      return res.status(500).json({ message: "Eroare la verificarea email-ului." });
    }

    if (results.length > 0) {
      return res.status(400).json({ message: "Email-ul este deja folosit." });
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);

      db.query(
        "INSERT INTO utilizatori (nume_utilizator, email, parola, prenume_utilizator) VALUES (?, ?, ?, ?)",
        [lastName, email, hashedPassword, firstName],
        (err, result) => {
          if (err) {
            console.error("Eroare la înregistrare:", err);
            return res.status(500).json({ message: "Eroare la înregistrare." });
          }
          res.status(201).json({ message: "Utilizator înregistrat cu succes!" });
        }
      );
    } catch (error) {
      console.error("Eroare la hash-uirea parolei:", error);
      return res.status(500).json({ message: "Eroare la procesarea parolei." });
    }
  });
};

// Autentificare utilizator - ACTUALIZAT să includă email-ul în token
export const loginUser = (req, res) => {
  const { email, password } = req.body;

  db.query("SELECT * FROM utilizatori WHERE email = ?", [email], async (err, results) => {
    if (err) {
      console.error("Eroare la căutarea utilizatorului:", err);
      return res.status(500).json({ message: "Eroare la autentificare." });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: "Email sau parolă incorectă." });
    }

    const user = results[0];
    
    try {
      const isMatch = await bcrypt.compare(password, user.parola);

      if (!isMatch) {
        return res.status(401).json({ message: "Email sau parolă incorectă." });
      }

      const token = jwt.sign({ 
        id: user.id_utilizator,
        email: user.email 
      }, process.env.JWT_SECRET, { expiresIn: "1h" });

      console.log(` Autentificare reușită pentru: ${user.email}`);

      res.json({
        token,
        message: "Autentificare reușită!",
        user: {
          firstName: user.nume_utilizator,
          lastName: user.prenume_utilizator,
          email: user.email,
        },
      });
    } catch (error) {
      console.error("Eroare la verificarea parolei:", error);
      return res.status(500).json({ message: "Eroare la autentificare." });
    }
  });
};

// Profil utilizator
export const getUserProfile = (req, res) => {
  const { email } = req.query;

  if (!email) return res.status(400).json({ message: "Email lipsă din cerere." });

  db.query(
    "SELECT nume_utilizator, prenume_utilizator, email FROM utilizatori WHERE email = ?",
    [email],
    (err, results) => {
      if (err) {
        console.error("Eroare la obținerea profilului:", err);
        return res.status(500).json({ message: "Eroare la baza de date." });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: "Utilizatorul nu a fost găsit." });
      }

      const user = results[0];
      res.status(200).json({
        firstName: user.nume_utilizator,
        lastName: user.prenume_utilizator,
        email: user.email,
      });
    }
  );
};

// Parola uitata
export const forgotPassword = (req, res) => {
  const { email } = req.body;

  if (!email) return res.status(400).json({ message: "Emailul este obligatoriu." });

  db.query("SELECT * FROM utilizatori WHERE email = ?", [email], (err, results) => {
    if (err) {
      console.error("Eroare la căutarea utilizatorului:", err);
      return res.status(500).json({ message: "Eroare la baza de date." });
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "Utilizatorul nu a fost găsit." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 3600000); // 1 oră de expirare

    // Inserăm token în tabela password_reset_tokens
    db.query(
      "INSERT INTO password_reset_tokens (email, token, expires_at, used, created_at) VALUES (?, ?, ?, 0, NOW())",
      [email, token, expires],
      async (err) => {
        if (err) {
          console.error("Eroare la salvarea tokenului:", err);
          return res.status(500).json({ message: "Eroare la salvarea tokenului." });
        }

        const resetLink = `http://localhost:5173/reset-password?token=${token}`;
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333; text-align: center;">Resetare parolă</h2>
            <p style="color: #666; font-size: 16px;">Ai cerut o resetare a parolei pentru contul tău.</p>
            <p style="color: #666; font-size: 16px;">Apasă pe butonul de mai jos pentru a reseta parola:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetLink}" style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Resetează parola</a>
            </div>
            <p style="color: #666; font-size: 14px;">Sau copiază și lipește acest link în browser:</p>
            <p style="color: #007bff; font-size: 14px; word-break: break-all;">${resetLink}</p>
            <p style="color: #999; font-size: 12px; margin-top: 30px;">Linkul expiră în 1 oră.</p>
            <p style="color: #999; font-size: 12px;">Dacă nu ai cerut această resetare, poți ignora acest email.</p>
          </div>
        `;

        try {
          await sendEmail(email, "Resetare parolă", html);
          res.json({ message: "Email de resetare trimis!" });
        } catch (error) {
          console.error("Eroare la trimiterea email-ului:", error);
          return res.status(500).json({ message: "Eroare la trimiterea email-ului." });
        }
      }
    );
  });
};

// Parola resetata
export const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) return res.status(400).json({ message: "Token și parolă sunt necesare." });

  // Verificăm tokenul în tabela password_reset_tokens
  db.query(
    "SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0 AND expires_at > NOW()",
    [token],
    async (err, results) => {
      if (err) {
        console.error("Eroare la căutarea tokenului:", err);
        return res.status(500).json({ message: "Eroare la baza de date." });
      }

      if (results.length === 0) {
        return res.status(400).json({ message: "Token invalid sau expirat." });
      }

      const email = results[0].email;

      try {
        const hashedPassword = await bcrypt.hash(password, 10);

        // Actualizăm parola în utilizatori
        db.query(
          "UPDATE utilizatori SET parola = ? WHERE email = ?",
          [hashedPassword, email],
          (err) => {
            if (err) {
              console.error("Eroare la actualizarea parolei:", err);
              return res.status(500).json({ message: "Eroare la salvarea parolei." });
            }

            // Marchez tokenul ca folosit
            db.query(
              "UPDATE password_reset_tokens SET used = 1 WHERE token = ?",
              [token],
              (err) => {
                if (err) console.error("Eroare la marcarea tokenului ca folosit:", err);
              }
            );

            res.json({ message: "Parola a fost resetată cu succes!" });
          }
        );
      } catch (error) {
        console.error("Eroare la procesarea parolei:", error);
        return res.status(500).json({ message: "Eroare la procesarea parolei." });
      }
    }
  );
};