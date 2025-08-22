import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";
import { useBackground } from "./Background";

function Register() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const navigate = useNavigate();
   const { isStaticBackground, toggleBackground } =useBackground();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (response.ok) {
        console.log(" Înregistrare reușită!");
        navigate("/"); // Duce utilizatorul înapoi la pagina de login
      } else {
        console.error(" Eroare la înregistrare:", data.message);
      }
    } catch (error) {
      console.error("Eroare la server:", error);
    }
  };

  return (
    <div className="app-container">
        <div className="corner-buttons">
<button
    onClick={toggleBackground}
    className="toggle-bg-btn"
    title={isStaticBackground ? 'Schimba la fundal animat' : 'Schimba la fundal static'}
      >
      {isStaticBackground ? 'GIF' : 'Static'}
  </button>
  </div>
      <div className="register-box">
        <div className="form-content">
          <input type="text" name="firstName" placeholder="Nume" className="input" onChange={handleChange} />
          <input type="text" name="lastName" placeholder="Prenume" className="input" onChange={handleChange} />
          <input type="email" name="email" placeholder="Email" className="input" onChange={handleChange} />
          <input type="password" name="password" placeholder="Parolă" className="input" onChange={handleChange} />
          <button onClick={handleRegister} className="register-btn">Înregistrează-te</button>
          <p className="register-text">
            Ai deja cont?{" "}
            <span className="register-link" onClick={() => navigate("/")}>
              Autentifică-te
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
