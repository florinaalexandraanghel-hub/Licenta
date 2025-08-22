// emailService.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Configurare transporter pentru Gmail
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // Email-ul tău Gmail
    pass: process.env.EMAIL_PASS, // Parola sau App Password pentru Gmail
  },
  tls: {
    rejectUnauthorized: false // Permite certificatele self-signed (doar pentru development)
  }
});

// Funcția pentru trimiterea email-urilor
export const sendEmail = async (to, subject, html) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: to,
      subject: subject,
      html: html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email trimis cu succes:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Eroare la trimiterea email-ului:', error);
    throw new Error('Eroare la trimiterea email-ului');
  }
};

// Funcție pentru verificarea configurației email
export const verifyEmailConfig = async () => {
  try {
    await transporter.verify();
    console.log('Configurația email este validă');
    return true;
  } catch (error) {
    console.error('Eroare la verificarea configurației email:', error);
    return false;
  }
};