import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import './App.css';
// ✅ IMPORTĂ LOGO-UL
import logo from './assets/logo.png'; // Înlocuiește cu path-ul real către logo
import { useBackground } from "./Background";

function Welcome(){
    const [user, setUser] = useState(null);
    const {isStaticBackground, toggleBackground} = useBackground();
    const navigate = useNavigate();
    

    useEffect(() => {
        // ✅ DEBUGGING PENTRU USER DATA
        console.log("🔍 Welcome component mounted/remounted");
        console.log("📍 Navigation state:", window.location.pathname);
        console.log("🕐 Timestamp:", new Date().toISOString());
        
        const storedUser = localStorage.getItem("user");
        console.log("📦 Date raw din localStorage:", storedUser);
        
        // ✅ VERIFICĂ TOATE CHEILE DIN LOCALSTORAGE
        console.log("🗄️ Toate cheile din localStorage:");
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            console.log(`  ${key}:`, value);
        }
        
        if(!storedUser){
            console.log("❌ Nu există date de utilizator, redirectare la login");
            navigate("/");
        } else {
            try {
                const parsedUser = JSON.parse(storedUser);
                console.log("✅ Date utilizator parsate:", parsedUser);
                console.log("👤 firstName:", parsedUser.firstName);
                console.log("👤 lastName:", parsedUser.lastName);
                console.log("📧 email:", parsedUser.email);
                console.log("🆔 id:", parsedUser.id);
                
                // ✅ VERIFICĂ DACĂ OBIECTUL ARE PROPRIETĂȚILE CORECTE
                console.log("🔬 Proprietăți disponibile în user object:", Object.keys(parsedUser));
                
                setUser(parsedUser);
            } catch (error) {
                console.error("❌ Eroare la parsarea datelor utilizator:", error);
                console.log("🔄 Ștergere date corupte și redirectare la login");
                localStorage.removeItem("user");
                navigate("/");
            }
        }        

        // ✅ CLEANUP FUNCTION PENTRU DEBUGGING
        return () => {
            console.log("🚪 Welcome component unmounting...");
            console.log("📍 Leaving from:", window.location.pathname);
            const currentUser = localStorage.getItem("user");
            console.log("📦 Date user la plecare:", currentUser);
        };
    }, [navigate]); // ✅ Adaugă navigate în dependency array

    // ✅ DEBUGGING PENTRU STAREA USER
    useEffect(() => {
        console.log("🔄 Starea user s-a schimbat:", user);
        if (user) {
            console.log("✅ User este setat, componenta ar trebui să afișeze numele");
        } else {
            console.log("⚠️ User este null, de aceea nu se afișează numele");
        }
    }, [user]);

    const handleLogout = () => {
        const confirm = window.confirm("Ești sigur că vrei să te deconectezi?");
        if(confirm) {
            localStorage.removeItem("user");
            localStorage.removeItem("token");
            
            console.log("🚪 Logout complet, fundal resetat");
            navigate("/");
        }
    };

    // ✅ DEBUGGING - AFIȘEAZĂ LOADING DACĂ USER NU ESTE ÎNCĂ SETAT
    if(!user) {
        console.log("⏳ Componenta nu se randează pentru că user este null");
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100vh',
                backgroundColor: '#f8f9fa',
                fontSize: '18px',
                color: '#6c757d'
            }}>
                ⏳ Se încarcă datele utilizatorului...
            </div>
        );
    }

    // ✅ VERIFICĂ DACĂ EXISTĂ NUMELE ȘI PRENUMELE ÎN OBIECTUL USER
    const displayName = () => {
        console.log("🏷️ Generare nume pentru afișare...");
        console.log("🔍 Verificare firstName:", user.firstName);
        console.log("🔍 Verificare lastName:", user.lastName);
        console.log("🔍 Verificare nume (complet):", user.nume); // ✅ Adăugat
        
        // ✅ PRIORITATE 1: Verifică câmpul 'nume' care conține numele complet
        if (user.nume) {
            console.log("✅ Găsit câmpul 'nume' cu numele complet");
            return user.nume;
        }
        // ✅ PRIORITATE 2: firstName + lastName (pentru compatibilitate)
        else if (user.firstName && user.lastName) {
            console.log("✅ Ambele nume sunt disponibile");
            return `${user.firstName} ${user.lastName}`;
        } else if (user.firstName) {
            console.log("⚠️ Doar firstName este disponibil");
            return user.firstName;
        } else if (user.lastName) {
            console.log("⚠️ Doar lastName este disponibil");
            return user.lastName;
        } else {
            console.log("❌ Nu există nume/prenume disponibil - verifică câmpurile din baza de date");
            return "Nume necunoscut";
        }
    };

return (
  <div className="app-container">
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
      
      <button
        onClick={handleLogout}
        className="logout-btn"
        title="Deconectează-te"
      >
        Logout
      </button>
    </div>

    {/* CONȚINUT CENTRAL */}
    <div className="welcome-content">
      <h2 className="welcome-title">Bine ai venit, {displayName()}!</h2>
      
      <div className="button-group">
        <button onClick={() => navigate("/profil")}>👤 Profil</button>
        <button onClick={() => navigate("/traseu")}>🗺️ Crează un traseu</button>
        <button onClick={() => navigate("/votare")}>📸 Votează poza preferată</button>
      </div>
    </div>
  </div>
);

}

export default Welcome;