import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";
import { useBackground } from "./Background";
import planeImage from "./assets/paper-plane.png";

function Login() {
  const { isStaticBackground, toggleBackground } = useBackground();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [step, setStep] = useState("form"); // "form", "animating", "plane"
  const [error, setError] = useState(""); // Pentru afișarea erorilor
  const [loading, setLoading] = useState(false); // Pentru starea de loading
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Șterge eroarea când utilizatorul începe să scrie
    if (error) setError("");
  };

  const handleLogin = async () => {
    // Validare de bază
    if (!formData.email || !formData.password) {
      setError("Toate câmpurile sunt obligatorii");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // ✅ CORECT - URL-ul corect cu /auth
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      // Verifică dacă răspunsul este JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        console.error('Non-JSON response:', textResponse);
        throw new Error('Serverul nu răspunde corect. Încearcă din nou.');
      }

      const data = await response.json();
      console.log('✅ JSON response:', data);
      
      if (response.ok && data.token) {
        // Login reușit
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        
        setStep("animating");

        // Secvența animată
        setTimeout(() => setStep("plane"), 2000);
        setTimeout(() => navigate("/welcome"), 4000);
      } else {
        // Login eșuat
        setError(data.message || "Email sau parolă incorecte");
      }
    } catch (error) {
      console.error("Login error:", error);
      setError(error.message || "Eroare la conectare. Verifică conexiunea.");
    } finally {
      setLoading(false);
    }
  };

  // Funcție pentru a naviga la înregistrare
  const handleRegisterClick = () => {
    navigate("/register");
  };

  // Permite login cu Enter
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !loading) {
      handleLogin();
    }
  };

 
  return (
    <div className={`app-container ${isStaticBackground ? 'static-background' : 'gif-background'}`}>
      {/* Butonul universal pentru schimbarea background-ului */}
      <button
        onClick={toggleBackground}
        className="universal-bg-toggle"
        title={isStaticBackground ? 'Schimbă la fundal animat' : 'Schimbă la fundal static'}
      >
        {isStaticBackground ? 'GIF' : 'Static'}
      </button>

      <div className="login-box-container">
        <div className={`login-box ${step === "animating" ? "animating" : ""}`}>
          {step === "form" && (
            <div className="form-content">
              {/* Afișează eroarea dacă există */}
              {error && (
                <div className="error-message" style={{
                  color: '#ff4444',
                  backgroundColor: '#ffebee',
                  padding: '10px',
                  borderRadius: '5px',
                  marginBottom: '15px',
                  fontSize: '14px',
                  border: '1px solid #ffcdd2'
                }}>
                  {error}
                </div>
              )}

              <input
                type="email"
                name="email"
                placeholder="Email"
                className="input"
                value={formData.email}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                disabled={loading}
                autoComplete="email"
              />
              <input
                type="password"
                name="password"
                placeholder="Parolă"
                className="input"
                value={formData.password}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                disabled={loading}
                autoComplete="current-password"
              />

              {/* Linkul pentru parolă uitată - aliniat la stânga, text mai mic */}
              <p className="forgot-text">
                Ai uitat parola?{" "}
                <span 
                  className="forgot-link" 
                  onClick={() => navigate("/forgot-password")}
                  style={{ cursor: 'pointer' }}
                >
                  Apasă aici
                </span>
              </p>

              <button 
                onClick={handleLogin} 
                className="login-btn"
                disabled={loading}
                style={{
                  opacity: loading ? 0.7 : 1,
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? "Se conectează..." : "Log In"}
              </button>

              {/* Textul pentru înregistrare - centrat, mai jos */}
              <p className="register-text">
                Nu ai cont?{" "}
                <span 
                  className="register-link" 
                  onClick={handleRegisterClick}
                  style={{ cursor: 'pointer' }}
                >
                  Înregistrează-te
                </span>
              </p>
            </div>
          )}

          {/* DOAR în timpul animației: colțuri și pliere */}
          {step === "animating" && (
            <>
              <div className="corner left"></div>
              <div className="corner right"></div>
              <div className="half-fold"></div>
            </>
          )}

          {/* DOAR când avionul zboară */}
          {step === "plane" && (
            <img src={planeImage} alt="Paper Plane" className="final-plane" />
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;