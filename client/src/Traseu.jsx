import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useBackground } from "./Background";

function Traseu() {
  const [regiuni, setRegiuni] = useState([]);
  const [tipuri, setTipuri] = useState([]);
  const [loadingRegiuni, setLoadingRegiuni] = useState(true);
  const [loadingTipuri, setLoadingTipuri] = useState(true);
  const [isRegenerare, setIsRegenerare] = useState(false);
  const navigate = useNavigate();
  const { isStaticBackground, toggleBackground } =useBackground();

  const [formData, setFormData] = useState({
    Regiune: "",
    Tipuri: [], // Array pentru selecție multiplă
    Buget: "",
    Numar_de_persoane: "",
    Pet_Friendly: "",
    Kid_Friendly: "",
    Accesibilitate: "",
    PerioadaInceput: "",
    PerioadaSfarsit: "",
    Numar_obiective: 5,
    AdresaPlecare: "", // Nou
    TipCombustibil: "benzina", // Nou
  });

  useEffect(() => {
    // Verifică dacă utilizatorul este autentificat
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Trebuie să te autentifici pentru a genera un traseu.");
      navigate("/login");
      return;
    }

    // Verifică dacă utilizatorul vine pentru regenerare
    const regenerare = localStorage.getItem("regenerareTraseu");
    const savedFormData = JSON.parse(localStorage.getItem("formDataTraseu"));
    
    if (regenerare === "true" && savedFormData) {
      console.log("Utilizatorul vine pentru regenerare, precompletez formularul:", savedFormData);
      setFormData(savedFormData);
      setIsRegenerare(true);
      localStorage.removeItem("regenerareTraseu");
    }

    // Încarcă regiunile
    fetch("http://localhost:5000/api/locatii/regiuni", {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(data => {
        setRegiuni(data);
        setLoadingRegiuni(false);
      })
      .catch(() => {
        setRegiuni([]);
        setLoadingRegiuni(false);
      });

    // Încarcă tipurile
    fetch("http://localhost:5000/api/locatii/tipuri-obiective", {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(data => {
        setTipuri(data);
        setLoadingTipuri(false);
      })
      .catch(() => {
        setTipuri([]);
        setLoadingTipuri(false);
      });
  }, [navigate]);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Handler pentru selecția multiplă de tipuri
  const handleTipToggle = (tip) => {
    setFormData(prev => ({
      ...prev,
      Tipuri: prev.Tipuri.includes(tip) 
        ? prev.Tipuri.filter(t => t !== tip)
        : [...prev.Tipuri, tip]
    }));
  };

  const handleTraseu = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Sesiunea a expirat. Te rog să te autentifici din nou.");
      navigate("/login");
      return;
    }

    if (!formData.Regiune || !formData.PerioadaInceput || !formData.PerioadaSfarsit || !formData.AdresaPlecare) {
      alert("Completează toate câmpurile obligatorii.");
      return;
    }


     // ✅ VALIDARE PENTRU DATE ÎN TRECUT
  const today = new Date().toISOString().split('T')[0];
  
  if (formData.PerioadaInceput < today) {
    alert("Data de început nu poate fi în trecut. Alege o dată de azi încolo.");
    return;
  }
  
  if (formData.PerioadaSfarsit < today) {
    alert("Data de sfârșit nu poate fi în trecut. Alege o dată de azi încolo.");
    return;
  }


    if (new Date(formData.PerioadaInceput) > new Date(formData.PerioadaSfarsit)) {
      alert("Data de început trebuie să fie înainte de data de sfârșit.");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/trasee/traseu", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (response.ok) {
        // Salvăm datele în localStorage
        localStorage.setItem("traseuGenerat", JSON.stringify(data.traseu));
        localStorage.setItem("formDataTraseu", JSON.stringify(formData));
        
        if (isRegenerare) {
          console.log("Traseu regenerat cu succes!");
        }
        
        navigate("/harta");
      } else {
        if (response.status === 401) {
          alert("Sesiunea a expirat. Te rog să te autentifici din nou.");
          navigate("/login");
        } else {
          alert("Eroare: " + data.message);
        }
      }
    } catch (err) {
      console.error("Eroare la server:", err);
      alert("Eroare la server.");
    }
  };

  const handleReset = () => {
    setFormData({
      Regiune: "",
      Tipuri: [],
      Buget: "",
      Numar_de_persoane: "",
      Pet_Friendly: "",
      Kid_Friendly: "",
      Accesibilitate: "",
      PerioadaInceput: "",
      PerioadaSfarsit: "",
      Numar_obiective: 5,
      AdresaPlecare: "",
      TipCombustibil: "benzina",
    });
    setIsRegenerare(false);
  };

return (
 <div className="traseu-page-container">
  <div className="corner-buttons">
<button
    onClick={toggleBackground}
    className="toggle-bg-btn"
    title={isStaticBackground ? 'Schimba la fundal animat' : 'Schimba la fundal static'}
      >
      {isStaticBackground ? 'GIF' : 'Static'}
  </button>
  </div>
  
   {/* Buton Înapoi */}
  <button
     onClick={() => navigate('/welcome')}
     style={{
       position: 'absolute',
       top: '20px',
       left: '20px',
       zIndex: 1000,
       width: '50px',
       height: '50px',
       borderRadius: '50%',
       backgroundColor: 'rgba(3, 30, 58, 0.55)',
       color: 'white',
       border: 'none',
       fontSize: '20px',
       cursor: 'pointer',
       boxShadow: '0 4px 12px rgba(4, 0, 66, 0.65)',
       display: 'flex',
       alignItems: 'center',
       justifyContent: 'center',
       transition: 'all 0.3s ease',
     }}
     onMouseEnter={(e) => {
       e.target.style.transform = 'scale(1.1)';
       e.target.style.backgroundColor = 'rgba(12, 72, 35, 0.50)';
       e.target.style.boxShadow = '0 6px 16px rgba(0, 47, 15, 0.65)';
     }}
     onMouseLeave={(e) => {
       e.target.style.transform = 'scale(1)';
       e.target.style.backgroundColor = 'rgba(3, 30, 58, 0.5)';
       e.target.style.boxShadow = '0 4px 12px rgba(4, 0, 66, 0.65)';
     }}
     title="Înapoi la pagina principală"
   >
     ←
   </button>

   <div className="app-container">
     {/* ȘTERS H2 - acum doar info-box-ul pentru regenerare */}
     {isRegenerare && (
       <div className="info-box">
         <p>
           <strong>💡 Modifică criteriile de mai jos și apasă „Generează Traseu" pentru un traseu nou!</strong>
         </p>
         <button className="reset-button" onClick={handleReset}>
           Resetează formularul
         </button>
       </div>
     )}

     <div className="form-traseu">
       {/* TITLUL PRINCIPAL ACUM ESTE AICI */}
       <div className="form-title">
         {isRegenerare
           ? "Modifică criteriile și regenerează traseul"
           : "Generează un traseu personalizat"}
       </div>

       <div>
         <label>Adresa de plecare *</label>
         <input
           type="text"
           name="AdresaPlecare"
           placeholder="Ex: București, România"
           className="input"
           value={formData.AdresaPlecare}
           onChange={handleChange}
           required
           style={
             isRegenerare && formData.AdresaPlecare
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         />
       </div>

       <div>
         <label>Regiunea *</label>
         {loadingRegiuni ? (
           <p>Se încarcă regiunile...</p>
         ) : regiuni.length > 0 ? (
           <select
             name="Regiune"
             value={formData.Regiune}
             onChange={handleChange}
             className="input"
             required
             style={
               isRegenerare && formData.Regiune
                 ? { borderColor: "#28a745", borderWidth: "2px" }
                 : {}
             }
           >
             <option value="">Selectează regiunea</option>
             {regiuni.map((r, i) => (
               <option key={i} value={r}>
                 {r}
               </option>
             ))}
           </select>
         ) : (
           <p>Nu există regiuni disponibile.</p>
         )}
       </div>

       {loadingTipuri ? (
         <div className="tipuri-container">
           <p>Se încarcă tipurile obiectivelor...</p>
         </div>
       ) : tipuri.length > 0 ? (
         <div className="tipuri-container">
           <label>Tipuri de obiective turistice:</label>
           <div className="tipuri-buttons">
             {tipuri.map((tip, i) => (
               <button
                 key={i}
                 type="button"
                 onClick={() => handleTipToggle(tip)}
                 className={`tip-button ${
                   formData.Tipuri.includes(tip) ? "selected" : ""
                 }`}
               >
                 {tip}
               </button>
             ))}
           </div>
           <small className="tipuri-info">
             Selectate:{" "}
             {formData.Tipuri.length > 0
               ? formData.Tipuri.join(", ")
               : "Niciuna"}
           </small>
         </div>
       ) : (
         <div className="tipuri-container">
           <p>Nu există tipuri de obiective disponibile.</p>
         </div>
       )}

       <div>
         <label>Buget total (lei) *</label>
         <input
           type="number"
           name="Buget"
           placeholder="Ex: 1000"
           className="input"
           value={formData.Buget}
           onChange={handleChange}
           required
           style={
             isRegenerare && formData.Buget
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         />
       </div>

       <div>
         <label>Tipul de combustibil</label>
         <select
           name="TipCombustibil"
           className="input"
           value={formData.TipCombustibil}
           onChange={handleChange}
           style={
             isRegenerare && formData.TipCombustibil
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         >
           <option value="benzina">Benzină</option>
           <option value="motorina">Motorină</option>
           <option value="gpl">GPL</option>
           <option value="electric">Electric</option>
           <option value="hibrid">Hibrid</option>
         </select>
       </div>

       <div>
         <label>Număr de persoane</label>
         <input
           type="number"
           name="Numar_de_persoane"
           placeholder="Ex: 2"
           className="input"
           value={formData.Numar_de_persoane}
           onChange={handleChange}
           style={
             isRegenerare && formData.Numar_de_persoane
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         />
       </div>

       <div>
         <label>Număr obiective</label>
         <input
           type="number"
           name="Numar_obiective"
           placeholder="Ex: 5"
           className="input"
           value={formData.Numar_obiective}
           onChange={handleChange}
           style={
             isRegenerare && formData.Numar_obiective
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         />
       </div>

       <div>
         <label>Cu animale de companie?</label>
         <select
           name="Pet_Friendly"
           className="input"
           value={formData.Pet_Friendly}
           onChange={handleChange}
           style={
             isRegenerare && formData.Pet_Friendly
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         >
           <option value="">Selectează</option>
           <option value="da">Da</option>
           <option value="nu">Nu</option>
         </select>
       </div>

       <div>
         <label>Potrivit pentru copii?</label>
         <select
           name="Kid_Friendly"
           className="input"
           value={formData.Kid_Friendly}
           onChange={handleChange}
           style={
             isRegenerare && formData.Kid_Friendly
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         >
           <option value="">Selectează</option>
           <option value="da">Da</option>
           <option value="nu">Nu</option>
         </select>
       </div>

       <div>
         <label>Accesibil pentru persoane cu dizabilități?</label>
         <select
           name="Accesibilitate"
           className="input"
           value={formData.Accesibilitate}
           onChange={handleChange}
           style={
             isRegenerare && formData.Accesibilitate
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         >
           <option value="">Selectează</option>
           <option value="da">Da</option>
           <option value="nu">Nu</option>
         </select>
       </div>

       <div>
         <label>Data de început *</label>
         <input
           type="date"
           name="PerioadaInceput"
           className="input"
           value={formData.PerioadaInceput}
           onChange={handleChange}
           required
           style={
             isRegenerare && formData.PerioadaInceput
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         />
       </div>

       <div>
         <label>Data de sfârșit *</label>
         <input
           type="date"
           name="PerioadaSfarsit"
           className="input"
           value={formData.PerioadaSfarsit}
           onChange={handleChange}
           required
           style={
             isRegenerare && formData.PerioadaSfarsit
               ? { borderColor: "#28a745", borderWidth: "2px" }
               : {}
           }
         />
       </div>

       <button onClick={handleTraseu} className="generate-button">
         {isRegenerare ? "🔄 Regenerează Traseu" : "✨ Generează Traseu"}
       </button>
     </div>
   </div>
 </div>
);

}

export default Traseu;