import mysql from "mysql2";
import dotenv from "dotenv";

dotenv.config(); // Încarcă variabilele din .env

const db = mysql.createConnection({
  host: process.env.DB_HOST, 
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
});

db.connect((err) => {
  if (err) {
    console.error(" Eroare la conectarea la MySQL:", err);
  } else {
    console.log("Conectat la MySQL!");
  }
});

export default db;
