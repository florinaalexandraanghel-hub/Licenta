import db from "../config/database.js";

export const getRegiuni = (req, res) => {
  const query = "SELECT DISTINCT regiune FROM locatii";
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: "Eroare la preluarea regiunilor." });
    const regiuni = results.map(row => row.regiune);
    res.json(regiuni);
  });
};

export const getTipuriObiective = (req, res) => {
  const query = "SELECT DISTINCT tip FROM locatii";
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: "Eroare la preluarea tipurilor obiectivelor." });
    const tipuri = results.map(row => row.tip);
    res.json(tipuri);
  });
};