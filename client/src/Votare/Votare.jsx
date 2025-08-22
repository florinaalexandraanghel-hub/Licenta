import { useEffect, useState } from "react";
import "./Votare.css";
import axios from "../config/axiosConfig.js";
import { useNavigate } from "react-router-dom";
import { useBackground } from "../Background.jsx";

function Votare() {
  const [comparatie, setComparatie] = useState(null);
  const [runda, setRunda] = useState(1);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState(null); // ✅ Adaugă state pentru erori
  const navigate = useNavigate();
  const {isStaticBackground, toggleBackground}=useBackground();

  const fetchComparatie = async () => {
    try {
      console.log('🔍 Încercare fetch comparație...');
      setLoading(true);
      setError(null);
      
      const res = await axios.get("/api/vot/comparatie");
      console.log('✅ Răspuns primit:', res);
      console.log('✅ Data:', res.data);
      
      setComparatie(res.data.comparatie);
    } catch (error) {
      console.error("❌ EROARE la încărcarea comparației:", error);
      console.error("❌ Error response:", error.response);
      console.error("❌ Error message:", error.message);
      
      setError(error.response?.data?.mesaj || error.message || 'Eroare necunoscută');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('🔄 Component mounted, încep fetch...');
    fetchComparatie();
  }, []);

  const handleVote = async (castigatoare, perdanta) => {
    try {
      console.log('🗳️ Încercare vot:', { castigatoare, perdanta });
      
      const response = await axios.post("/api/vot/voteaza", {
        id_foto_castigatoare: castigatoare,
        id_foto_perdante: perdanta
      });
      
      console.log('✅ Vot reușit:', response.data);

      if (runda >= 5) {
        setFinished(true);
      } else {
        setRunda((prev) => prev + 1);
        fetchComparatie();
      }
    } catch (error) {
      console.error("❌ EROARE la votare:", error);
      console.error("❌ Error response:", error.response);
      
      setError(error.response?.data?.mesaj || 'Eroare la votare');
    }
  };

  const handleContinue = () => {
    setRunda(1);
    setFinished(false);
    fetchComparatie();
  };

  const handleBack = () => {
    navigate("/welcome");
  };

  // ✅ Afișare eroare dacă există
  if (error) {
    return (
      <div className="wrapper">
         <div className="corner-buttons">
          <button
            onClick={toggleBackground}
            className="toggle-bg-btn"
            title={isStaticBackground ? 'Schimba la fundal animat':'Schimba la fundal static'}
            >
             {isStaticBackground ? 'GIF': 'Static'}
          </button>
         </div>

        <div className="card">
          <h2 className="title">Eroare</h2>
          <p style={{color: 'red'}}>{error}</p>
          <button className="button" onClick={() => {
            setError(null);
            fetchComparatie();
          }}>
            Încearcă din nou
          </button>
          <button className="button" onClick={handleBack}>
            Înapoi
          </button>
        </div>
      </div>
    );
  }

  if (loading || !comparatie) {
    return (
      <div className="wrapper">
        <div className="card">
          <div className="loading">Se încarcă...</div>
          <p>Se caută fotografii pentru comparație...</p>
        </div>
      </div>
    );
  }

  const { locatie, foto1, foto2 } = comparatie;

  return (
    <div className="wrapper">
      <div className="card">
        <h2 className="title">
          {locatie.nume} — {locatie.oras}, {locatie.judet}
        </h2>

        {!finished ? (
          <>
            <div className="imagesContainer">
              <img
                src={foto1.url}
                alt="Foto 1"
                className="foto"
                onClick={() => handleVote(foto1.id, foto2.id)}
              />
              <div className="vs">VS</div>
              <img
                src={foto2.url}
                alt="Foto 2"
                className="foto"
                onClick={() => handleVote(foto2.id, foto1.id)}
              />
            </div>
            <p className="runda">Runda {runda} din 5</p>
            
        
          </>
        ) : (
          <div className="finalButtons">
            <button className="button" onClick={handleBack}>Înapoi la pagina principală</button>
            <button className="button" onClick={handleContinue}>Continuă votarea</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Votare;