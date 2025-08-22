import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import "./ResetPassword.css";
import logo from "../assets/logo.png";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStaticBackground, setIsStaticBackground] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const containerRef = useRef(null);

  useEffect(() => {
    // Verifică dacă există token
    if (!token) {
      setError("Token invalid. Te rugăm să soliciți din nou resetarea parolei.");
      return;
    }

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
  }, [token]);

  useEffect(() => {
    if(containerRef.current) {
      if(isStaticBackground) {
        containerRef.current.className = 'app-container static-background';
      } else {
        containerRef.current.className = 'app-container gif-background';
      }
    }
  }, [isStaticBackground]);

  // Countdown pentru redirectare
  useEffect(() => {
    let interval;
    if (countdown > 0) {
      interval = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (countdown === 0 && message) {
      // Redirectare către login după countdown
      navigate("/");
    }
    
    return () => clearInterval(interval);
  }, [countdown, message, navigate]);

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

  const handleReset = async () => {
    setError("");
    setMessage("");
    
    if (!password || !confirm) {
      setError("Completează toate câmpurile.");
      return;
    }

    if (password.length < 6) {
      setError("Parola trebuie să aibă cel puțin 6 caractere.");
      return;
    }

    if (password !== confirm) {
      setError("Parolele nu se potrivesc.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("Parola a fost resetată cu succes!");
        setPassword("");
        setConfirm("");
        // Începe countdown pentru redirectare
        setCountdown(5);
      } else {
        setError(data.message || "Eroare la resetarea parolei.");
      }
    } catch (err) {
      setError("Eroare de rețea. Te rugăm să încerci din nou.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleReset();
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
      <div className="welcome-content reset-password-content">
        <h2 className="welcome-title">Setează parolă nouă</h2>
        
        {/* CHENARUL CU INPUT-URI ȘI BUTON */}
        <div className="reset-password-form">
          <input
            type="password"
            placeholder="Parolă nouă"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            className="reset-password-input"
            autoComplete="new-password"
          />
          
          <input
            type="password"
            placeholder="Confirmă parola"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            className="reset-password-input"
            autoComplete="new-password"
          />
          
          <button 
            onClick={handleReset}
            disabled={isLoading || !password.trim() || !confirm.trim()}
            className="reset-password-button"
          >
            {isLoading ? 'Se resetează...' : 'Resetează parola'}
          </button>
        </div>

        {/* Mesaje de eroare și succes */}
        {error && (
          <div className="reset-password-message error">
            {error}
          </div>
        )}
        
        {message && (
          <div className="reset-password-message success">
            {message}
            {countdown > 0 && (
              <div className="countdown">
                Vei fi redirectat la autentificare în {countdown} secunde...
              </div>
            )}
          </div>
        )}


      </div>
    </div>
  );
}

export default ResetPassword;