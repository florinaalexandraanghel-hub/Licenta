import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import './ForgotPassword.css';
import logo from '../assets/logo.png'; // Înlocuiește cu path-ul real către logo

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStaticBackground, setIsStaticBackground] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    // Verifică preferința pentru fundal din localStorage
    const staticPreference = localStorage.getItem("staticBackground");
    if(staticPreference === "true") {
      setIsStaticBackground(true);
    }

    // Aplică clasa la containerul local
    const applyInitialBackground = () => {
      if(containerRef.current && staticPreference !== "true") {
        containerRef.current.className = 'app-container gif-background';
      } else if(containerRef.current && staticPreference === "true") {
        containerRef.current.className = 'app-container static-background';
      }
    };
    
    setTimeout(applyInitialBackground, 100);
  }, []);

  useEffect(() => {
    if(containerRef.current) {
      if(isStaticBackground) {
        containerRef.current.className = 'app-container static-background';
      } else {
        containerRef.current.className = 'app-container gif-background';
      }
    }
  }, [isStaticBackground]);

  const toggleBackground = () => {
    const newState = !isStaticBackground;
    setIsStaticBackground(newState);
    localStorage.setItem("staticBackground", newState.toString());
    
    if(containerRef.current) {
      if(newState) {
        containerRef.current.className = 'app-container static-background';
      } else {
        containerRef.current.className = 'app-container gif-background';
      }
    }
  };

  const handleSubmit = async () => {
    setError("");
    setMessage("");
    
    if (!email) {
      setError("Te rugăm să introduci un email.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("Verifică emailul pentru linkul de resetare.");
        setEmail("");
      } else {
        setError(data.message || "Eroare la trimiterea emailului.");
      }
    } catch (err) {
      setError("Eroare de rețea. Te rugăm să încerci din nou.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  return (
    <div className="app-container" ref={containerRef}>
      {/* LOGO ÎN COLȚUL STÂNG SUS */}
      <div className="corner-logo">
        <img
          src={logo}
          alt="Logo TuristApp"
          className="logo-image"
          onMouseEnter={(e) => e.target.style.transform = 'scale(1.1)'}
          onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
        />
      </div>

      {/* BUTOANE ÎN COLȚUL DREPT SUS */}
      <div className="corner-buttons">
        <button
          onClick={toggleBackground}
          className="toggle-bg-btn"
          title={isStaticBackground ? 'Schimbă la fundal animat' : 'Schimbă la fundal static'}
        >
          {isStaticBackground ? 'GIF' : 'Static'}
        </button>
      </div>

      {/* CONȚINUT CENTRAL */}
      <div className="welcome-content forgot-password-content">
        <h2 className="welcome-title">Resetare parolă</h2>
        
        {/* CHENARUL CU INPUT ȘI BUTON */}
        <div className="forgot-password-form">
          <input
            type="email"
            placeholder="Adresa de email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            className="forgot-password-input"
          />
          
          <button 
            onClick={handleSubmit}
            disabled={isLoading || !email.trim()}
            className="forgot-password-button"
          >
            {isLoading ? 'Se trimite...' : 'Trimite link de resetare'}
          </button>
        </div>

        {/* Mesaje de eroare și succes */}
        {error && (
          <div className="forgot-password-message error">
            {error}
          </div>
        )}
        
        {message && (
          <div className="forgot-password-message success">
            {message}
          </div>
        )}

        {/* Link pentru întoarcere la login */}
        <div className="back-to-login">
          <Link to="/">← Înapoi la autentificare</Link>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;