import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useBackground } from "./Background";
import L from "leaflet";

// Marker default fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

// Iconuri personalizate pentru diferite tipuri de markere
const createCustomIcon = (color, symbol) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        color: white;
        font-weight: bold;
      ">${symbol}</div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15]
  });
};

const startIcon = createCustomIcon('#FF4444', '🏠'); // Roșu pentru plecare
const destinationIcon = createCustomIcon('#4444FF', '📍'); // Albastru pentru obiective


export default function Harta() {
  const navigate = useNavigate();
  const [traseu, setTraseu] = useState([]);
  const [formData, setFormData] = useState(null);
  const [traseuComplet, setTraseuComplet] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [currentObjectiveIndex, setCurrentObjectiveIndex] = useState(0);
   const { isStaticBackground, toggleBackground } =useBackground();

  useEffect(() => {
    const savedTraseu = JSON.parse(localStorage.getItem("traseuGenerat"));
    const savedForm = JSON.parse(localStorage.getItem("formDataTraseu"));

    console.log("Saved Traseu:", savedTraseu);
    console.log("Saved Form:", savedForm);

    if (!savedTraseu || !savedForm) {
      alert("Nu există traseu generat. Te redirecționăm...");
      navigate("/");
      return;
    }

    const obiective = savedTraseu.obiective || [];
    console.log("Obiective extrase:", obiective);
    
    setTraseu(obiective);
    setFormData(savedForm);
    setTraseuComplet(savedTraseu);
    setIsLoading(false);
  }, [navigate]);

  // Funcție pentru animația traseului
  const startRouteAnimation = (fullRoute) => {
    if (!fullRoute || fullRoute.length === 0) return;
    
    setIsAnimating(true);
    setAnimatedCoordinates([]);
    setAnimationProgress(0);
    
    const animationDuration = 2000; // 2 secunde
    const totalPoints = fullRoute.length;
    const intervalTime = animationDuration / totalPoints;
    
    console.log("🎬 Începe animația rutei cu", totalPoints, "puncte");
    
    let currentIndex = 0;
    
    const animationInterval = setInterval(() => {
      if (currentIndex < totalPoints) {
        setAnimatedCoordinates(prev => [...prev, fullRoute[currentIndex]]);
        setAnimationProgress(((currentIndex + 1) / totalPoints) * 100);
        currentIndex++;
      } else {
        clearInterval(animationInterval);
        setIsAnimating(false);
        setAnimationProgress(100);
        console.log("✅ Animația rutei s-a terminat");
      }
    }, intervalTime);
  };

  // Funcție pentru restart animație
  const restartAnimation = () => {
    if (routeCoordinates.length > 0) {
      startRouteAnimation(routeCoordinates);
    }
  };
  const fetchRealRoutes = async () => {
    if (!traseuComplet?.coordonatePlecare || !traseu || traseu.length === 0) {
      console.log("Nu avem suficiente date pentru a calcula ruta");
      return;
    }

    setLoadingRoute(true);
    console.log("🛣️ Calculez rute reale...");

    try {
      const allPoints = [];
      
      // Adaugă punctul de plecare
      if (traseuComplet.coordonatePlecare?.lat && traseuComplet.coordonatePlecare?.lng) {
        allPoints.push([traseuComplet.coordonatePlecare.lat, traseuComplet.coordonatePlecare.lng]);
      }
      
      // Adaugă toate obiectivele
      traseu.forEach((loc) => {
        if (loc.longitudine && loc.latitudine) {
          allPoints.push([parseFloat(loc.latitudine), parseFloat(loc.longitudine)]);
        }
      });

      console.log("🗺️ Puncte pentru routing:", allPoints);

      if (allPoints.length < 2) {
        console.log("Nu avem suficiente puncte pentru routing");
        setRouteCoordinates(allPoints);
        return;
      }

      // Calculează o singură rută pentru toate punctele (mai rapid)
      const coordinates = allPoints.map(point => `${point[1]},${point[0]}`).join(';');
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;
      
      try {
        const response = await fetch(osrmUrl);
        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes[0]) {
          const route = data.routes[0];
          const routeCoords = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
          
          console.log("✅ Rută calculată cu succes:", routeCoords.length, "coordonate");
          setRouteCoordinates(routeCoords);
          
        } else {
          console.warn("Nu s-a putut calcula ruta, folosesc linie dreaptă");
          setRouteCoordinates(allPoints);
        }
      } catch (error) {
        console.warn("Eroare la calculul rutei:", error);
        setRouteCoordinates(allPoints);
      }
      
    } catch (error) {
      console.error("❌ Eroare la fetch rută:", error);
      const fallbackRoute = createStraightLineCoordinates();
      setRouteCoordinates(fallbackRoute);
    } finally {
      setLoadingRoute(false);
    }
  };

  // Funcție fallback pentru linie dreaptă
  const createStraightLineCoordinates = () => {
    const coordinates = [];
    
    if (traseuComplet?.coordonatePlecare?.lat && traseuComplet?.coordonatePlecare?.lng) {
      coordinates.push([traseuComplet.coordonatePlecare.lat, traseuComplet.coordonatePlecare.lng]);
    }
    
    traseu.forEach((loc) => {
      if (loc.latitudine && loc.longitudine) {
        coordinates.push([parseFloat(loc.latitudine), parseFloat(loc.longitudine)]);
      }
    });
    
    return coordinates;
  };

  // Încarcă rutele când datele sunt gata
  useEffect(() => {
    if (!isLoading && traseuComplet && traseu.length > 0) {
      fetchRealRoutes();
    }
  }, [isLoading, traseuComplet, traseu]);

  const handleRegenerare = () => {
    localStorage.setItem("formDataTraseu", JSON.stringify(formData));
    localStorage.setItem("regenerareTraseu", "true");
    navigate("/traseu");
  };

  const handleRegenerareDirecta = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/api/trasee/traseu", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok) {
        const obiective = data.traseu?.obiective || data.obiective || [];
        setTraseu(obiective);
        setTraseuComplet(data.traseu || data);
        localStorage.setItem("traseuGenerat", JSON.stringify(data.traseu || data));
        alert("Traseu regenerat cu succes!");
        setRouteCoordinates([]);
        setTimeout(() => fetchRealRoutes(), 1000);
      } else {
        alert("Eroare la regenerare: " + data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Eroare la server");
    }
  };

  const handleSalveaza = async () => {
    try {
      const token = localStorage.getItem("token");
      
      console.log("🔍 DEBUG FRONTEND - Variabile înainte de trimitere:");
      console.log("  - traseu:", traseu);
      console.log("  - traseuComplet:", traseuComplet);
      console.log("  - traseuComplet?.buget:", traseuComplet?.buget);
      console.log("  - traseuComplet?.buget?.total:", traseuComplet?.buget?.total);
      console.log("  - traseuComplet?.persoane:", traseuComplet?.persoane);
      console.log("  - formData:", formData);
      
      const dataDeTrimis = {
        traseu: {
          obiective: traseu,
          destinatie: traseuComplet?.destinatie,
          buget: traseuComplet?.buget,
          durata: traseuComplet?.durata,
          persoane: traseuComplet?.persoane,
          evenimente: traseuComplet?.evenimente || [],
          PerioadaInceput: formData?.PerioadaInceput,
          PerioadaSfarsit: formData?.PerioadaSfarsit
        }
      };

      console.log("📤 Date trimise către server:", JSON.stringify(dataDeTrimis, null, 2));

      if (!dataDeTrimis.traseu.buget || dataDeTrimis.traseu.buget.total === undefined || dataDeTrimis.traseu.buget.total === null) {
        console.log("❌ ATENȚIE: Bugetul este NULL/UNDEFINED!");
        console.log("  - traseuComplet?.buget:", traseuComplet?.buget);
      }
      
      if (dataDeTrimis.traseu.persoane === undefined || dataDeTrimis.traseu.persoane === null) {
        console.log("❌ ATENȚIE: Persoanele sunt NULL/UNDEFINED!");
        console.log("  - traseuComplet?.persoane:", traseuComplet?.persoane);
      }

      const res = await fetch("http://localhost:5000/api/trasee/salveaza-traseu", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(dataDeTrimis),
      });

      const data = await res.json();
      
      console.log("📥 Răspuns de la server:", data);
      
      if (res.ok) {
        alert("Traseul a fost salvat cu succes!");
        console.log("✅ Salvare reușită:", data);
      } else {
        console.error("❌ Eroare server:", data);
        alert("Eroare la salvare: " + data.message);
      }
    } catch (err) {
      console.error("❌ Eroare la salvare:", err);
      alert("Eroare la server: " + err.message);
    }
  };

  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        backgroundColor: '#f8f9fa'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ 
            width: '60px', 
            height: '60px', 
            border: '4px solid #e3f2fd',
            borderTop: '4px solid #2196f3',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }}></div>
          <p style={{ fontSize: '18px', color: '#495057' }}>Se încarcă traseul...</p>
        </div>
      </div>
    );
  }

  if (!traseu || traseu.length === 0) {
    console.log("Traseu este gol sau nu există:", traseu);
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        backgroundColor: '#f8f9fa'
      }}>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2 style={{ color: '#dc3545', marginBottom: '20px' }}>❌ Nu există traseu disponibil</h2>
          <button 
            onClick={() => navigate("/")}
            style={{
              padding: '12px 24px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              cursor: 'pointer'
            }}
          >
            Înapoi la pagina principală
          </button>
        </div>
      </div>
    );
  }

  console.log("Traseu complet:", traseu);
  console.log("Coordonate plecare:", traseuComplet?.coordonatePlecare);

  // Determină centrul hărții
  let center = [45.9432, 24.9668]; // Default România
  
  if (traseuComplet?.coordonatePlecare?.lat && traseuComplet?.coordonatePlecare?.lng) {
    center = [traseuComplet.coordonatePlecare.lat, traseuComplet.coordonatePlecare.lng];
    console.log("Centru hartă setat la punctul de plecare:", center);
  } else if (traseu[0]?.latitudine && traseu[0]?.longitudine) {
    center = [parseFloat(traseu[0].latitudine), parseFloat(traseu[0].longitudine)];
    console.log("Centru hartă setat la primul obiectiv:", center);
  }

  // ✅ FUNCȚIILE PENTRU NAVIGAREA PRIN OBIECTIVE
const nextObjective = () => {
  setCurrentObjectiveIndex(prev => 
    prev < traseu.length - 1 ? prev + 1 : 0 // Loop la început
  );
};

const prevObjective = () => {
  setCurrentObjectiveIndex(prev => 
    prev > 0 ? prev - 1 : traseu.length - 1 // Loop la sfârșit
  );
};

  return (
    <div >
      {/* CSS pentru animații */}
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          
          .custom-marker {
            background: none !important;
            border: none !important;
          }
        `}
      </style>

 <div className="corner-buttons">
  <button
    onClick={toggleBackground}
    className="toggle-bg-btn"
    title={isStaticBackground ? 'Schimba la fundal animat' : 'Schimba la fundal static'}
      >
      {isStaticBackground ? 'GIF' : 'Static'}
  </button>
  </div>

      {/* BUTON ÎNAPOI */}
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

      <h2 style={{ 
        textAlign: 'center',
        marginTop: '80px',
        marginBottom: '30px',
        color: 'rgba(224, 223, 158, 0.9)',
        fontSize: '33px',
        fontWeight: 'bold',
        textShadow:'2px 2px 4px rgba(47, 49, 36, 0.75)'
      }}>
         Traseul tău personalizat
      </h2>
      
      {/* Container principal cu layout flexibil */}
       <div style={{
        display: 'flex',
        gap: '30px',
        maxWidth: '1600px',
        margin: '0 auto',
        minHeight: '10px'
      }}>
        
        {/* PARTEA STÂNGA - HARTA */}
        <div style={{
          flex: 'none',
          width: '880px',
          height: '600px',
          backgroundColor: 'white',
          borderRadius: '15px',
          padding: '20px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)',
          border: '1px solid #e9ecef'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px'
          }}>
            <h3 style={{ 
              margin: '0',
              color: '#495057',
              fontSize: '1.3rem',
              fontWeight: '600'
            }}>
              🗺️ Harta traseului
            </h3>
          </div>
          
          <div style={{ 
            height: "500px",
            borderRadius: '10px',
            overflow: 'hidden',
            border: '2px solid #dee2e6',
            position: 'relative'
          }}>
            <MapContainer center={center} zoom={8} style={{ height: "100%", width: "100%" }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              
              {/* Linia roșie pentru ruta reală pe drumuri */}
              {routeCoordinates.length > 1 && (
                <Polyline 
                  positions={routeCoordinates}
                  pathOptions={{
                    color: '#FF0000',
                    weight: 4,
                    opacity: 0.8,
                    lineCap: 'round',
                    lineJoin: 'round'
                  }}
                />
              )}

              {/* Indicator loading pentru rută */}
              {loadingRoute && (
                <div style={{
                  position: 'absolute',
                  top: '10px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  zIndex: 1000
                }}>
                  🛣️ Calculez ruta pe drumuri...
                </div>
              )}
              
              {/* MARKER PENTRU PUNCTUL DE PLECARE */}
              {traseuComplet?.coordonatePlecare?.lat && traseuComplet?.coordonatePlecare?.lng && (
                <Marker 
                  position={[traseuComplet.coordonatePlecare.lat, traseuComplet.coordonatePlecare.lng]}
                  icon={startIcon}
                >
                  <Popup>
                    <div style={{ textAlign: 'center' }}>
                      <strong>🏠 PUNCT DE PLECARE</strong><br />
                      <p style={{ margin: '8px 0', fontSize: '14px' }}>
                        {traseuComplet.coordonatePlecare.adresaFormatata || traseuComplet.adresaPlecare}
                      </p>
                      {traseuComplet.tipCombustibil && (
                        <p style={{ margin: '4px 0', fontSize: '12px', color: '#666' }}>
                          🚗 Combustibil: {traseuComplet.tipCombustibil}
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              )}
              
              {/* MARKERE PENTRU OBIECTIVE */}
              {traseu.map((loc, i) => {
                console.log(`Locația ${i}:`, loc);
                
                if (!loc || typeof loc.latitudine === 'undefined' || typeof loc.longitudine === 'undefined') {
                  console.log(`Locația ${i} nu are coordonate valide`);
                  return null;
                }
                
                return (
                  <Marker 
                    key={`obiectiv-${i}`}
                    position={[parseFloat(loc.latitudine), parseFloat(loc.longitudine)]}
                    icon={destinationIcon}
                  >
                    <Popup>
                      <div style={{ minWidth: '200px' }}>
                        <strong>📍 {loc.denumire_locatie || 'Locație necunoscută'}</strong>
                        <div style={{ 
                          display: 'inline-block', 
                          marginLeft: '8px',
                          backgroundColor: '#007bff',
                          color: 'white',
                          borderRadius: '50%',
                          width: '20px',
                          height: '20px',
                          textAlign: 'center',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          lineHeight: '20px'
                        }}>
                          {i + 1}
                        </div>
                        <br />
                        <p style={{ margin: '8px 0' }}>
                          🏛️ <strong>Tip:</strong> {loc.tip}<br />
                          📍 <strong>Locație:</strong> {loc.oras_localitate}, {loc.judet}<br />
                          ⭐ <strong>Scor:</strong> {loc.scor}/5
                        </p>
                        {loc.pret_acces && parseFloat(loc.pret_acces) > 0 && (
                          <p style={{ margin: '4px 0', color: '#007bff' }}>
                            💰 <strong>Preț intrare:</strong> {loc.pret_acces} RON/persoană
                          </p>
                        )}
                        {parseFloat(loc.pret_acces) === 0 && (
                          <p style={{ margin: '4px 0', color: '#28a745' }}>
                            🆓 <strong>Intrare gratuită</strong>
                          </p>
                        )}
                        <div style={{ margin: '8px 0', fontSize: '12px', color: '#666' }}>
                          <p>🏠 Pet friendly: {loc.pet_friendly === '1' ? '✅' : '❌'}</p>
                          <p>👶 Kid friendly: {loc.kid_friendly === '1' ? '✅' : '❌'}</p>
                          <p>♿ Accesibil: {loc.accesibility === '1' ? '✅' : '❌'}</p>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </div>
        
        {/* PARTEA DREAPTĂ - DETALII TRASEU ÎN CHENARE SEPARATE */}
<div style={{
  flex: 'none',
  width: '700px',
  height: '500px',
  flexDirection: 'column',
  gap: '20px',
  display: 'flex' // ✅ ADĂUGAT pentru layout vertical
}}>
  
  {/* EVENIMENTE - Caseta nouă (păstrată la fel) */}
  {traseuComplet?.evenimente && traseuComplet.evenimente.length > 0 && (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '15px',
      padding: '25px',
      boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)',
      border: '1px solid #e9ecef',
      height: 'fit-content'
    }}>
      <h3 style={{ 
        margin: '0 0 20px 0',
        color: '#495057',
        fontSize: '1.3rem',
        fontWeight: '600',
        textAlign: 'center',
        borderBottom: '2px solid #dc3545',
        paddingBottom: '10px'
      }}>
        🎉 Evenimente
      </h3>
      
      <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
        {traseuComplet.evenimente.map((eveniment, index) => (
          <div key={index} style={{
            backgroundColor: '#ffffff',
            border: '1px solid #dee2e6',
            borderRadius: '10px',
            padding: '15px',
            marginBottom: '12px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(220, 53, 69, 0.15)';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.05)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
          >
            <div style={{ fontWeight: 'bold', color: '#dc3545', marginBottom: '8px', fontSize: '14px' }}>
              🎪 {eveniment.nume || eveniment.denumire || 'Eveniment'}
            </div>
            
            <div style={{ fontSize: '12px', color: '#666', lineHeight: '1.4' }}>
              <p style={{ margin: '4px 0' }}>
                📍 <strong>Locație:</strong> {eveniment.localitate || eveniment.oras}, {eveniment.judet}
              </p>
              <p style={{ margin: '4px 0' }}>
                📅 <strong>Perioada:</strong> {eveniment.data_inceput && eveniment.data_sfarsit 
                  ? `${new Date(eveniment.data_inceput).toLocaleDateString('ro-RO')} - ${new Date(eveniment.data_sfarsit).toLocaleDateString('ro-RO')}`
                  : eveniment.perioada || 'Nu este specificată'
                }
              </p>
              
              {eveniment.pret && parseFloat(eveniment.pret) > 0 ? (
                <p style={{ margin: '4px 0', color: '#dc3545', fontWeight: 'bold' }}>
                  💰 <strong>Preț:</strong> {eveniment.pret} RON
                </p>
              ) : (
                <p style={{ margin: '4px 0', color: '#28a745', fontWeight: 'bold' }}>
                  🆓 <strong>Intrare gratuită</strong>
                </p>
              )}
              
              {eveniment.descriere && (
                <div style={{ 
                  marginTop: '8px', 
                  fontStyle: 'italic', 
                  fontSize: '11px',
                  color: '#6c757d',
                  backgroundColor: '#f8f9fa',
                  padding: '6px',
                  borderRadius: '4px'
                }}>
                  {eveniment.descriere}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )}
  
  {/* ✅ CHENAR SEPARAT PENTRU DETALII TRASEU */}
  <div style={{
    backgroundColor: 'white',
    borderRadius: '15px',
    padding: '20px',
    boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e9ecef',
    flex: 'none',
    height: 'fit-content'
  }}>
    <h3 style={{ 
      margin: '0 0 15px 0',
      color: '#495057',
      fontSize: '1.2rem',
      fontWeight: '600',
      textAlign: 'center',
      borderBottom: '2px solid #1c4826ff',
      paddingBottom: '8px'
    }}>
       Detalii traseu
    </h3>
    
    {/* Informații despre traseu în format compact */}
    {traseuComplet && (
      <div style={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '12px',
        marginBottom: '15px'
      }}>
        <div style={{ fontSize: '13px' }}>
          <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center' }}>
            <span style={{ marginRight: '6px' }}>📍</span>
            <strong>Plecare:</strong>
          </p>
          <span style={{ fontSize: '12px', color: '#666', marginLeft: '18px' }}>
            {traseuComplet.adresaPlecare || 'Necunoscut'}
          </span>
        </div>
        
        <div style={{ fontSize: '13px' }}>
          <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center' }}>
            <span style={{ marginRight: '6px' }}>🎯</span>
            <strong>Destinație:</strong>
          </p>
          <span style={{ fontSize: '12px', color: '#666', marginLeft: '18px' }}>
            {traseuComplet.destinatie}
          </span>
        </div>
        
        <div style={{ fontSize: '13px' }}>
          <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center' }}>
            <span style={{ marginRight: '6px' }}>👥</span>
            <strong>Persoane:</strong>
          </p>
          <span style={{ fontSize: '12px', color: '#666', marginLeft: '18px' }}>
            {traseuComplet.persoane}
          </span>
        </div>
        
        <div style={{ fontSize: '13px' }}>
          <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center' }}>
            <span style={{ marginRight: '6px' }}>📅</span>
            <strong>Durata:</strong>
          </p>
          <span style={{ fontSize: '12px', color: '#666', marginLeft: '18px' }}>
            {traseuComplet.durata || 'Nu este specificată'}
          </span>
        </div>

        {traseuComplet.buget && (
          <div style={{ gridColumn: 'span 2', fontSize: '13px' }}>
            <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center' }}>
              <span style={{ marginRight: '6px' }}>💰</span>
              <strong>Buget total:</strong>
              <span style={{ marginLeft: '8px', color: '#28a745', fontWeight: 'bold' }}>
                {traseuComplet.buget.total || traseuComplet.buget} RON
              </span>
            </p>
          </div>
        )}

        {formData?.PerioadaInceput && formData?.PerioadaSfarsit && (
          <div style={{ gridColumn: 'span 2', fontSize: '13px' }}>
            <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center' }}>
              <span style={{ marginRight: '6px' }}>🗓️</span>
              <strong>Perioada:</strong>
              <span style={{ marginLeft: '8px', color: '#495057' }}>
                {new Date(formData.PerioadaInceput).toLocaleDateString('ro-RO')} - {new Date(formData.PerioadaSfarsit).toLocaleDateString('ro-RO')}
              </span>
            </p>
          </div>
        )}
      </div>
    )}

    {/* Informații despre buget detaliat - compact */}
    {traseuComplet?.buget && typeof traseuComplet.buget === 'object' && (
      <div style={{ 
        backgroundColor: '#e8f5e8', 
        padding: '10px', 
        borderRadius: '8px', 
        marginBottom: '15px',
        border: '1px solid #c3e6c3'
      }}>
        <h4 style={{ 
          margin: '0 0 8px 0', 
          color: '#155724',
          fontSize: '0.9rem',
          fontWeight: '600'
        }}>
          Buget cheltuit:
        </h4>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px', fontSize: '11px' }}>
          {traseuComplet.buget.intrari && (
            <span>🎫 Intrări: {traseuComplet.buget.intrari} RON</span>
          )}
          
          {traseuComplet.buget.combustibil && (
            <span>⛽ Combustibil: {traseuComplet.buget.combustibil} RON</span>
          )}
        </div>
      </div>
    )}

    {/* Butoane de acțiune - mai compacte */}
    <div style={{ 
      display: 'flex', 
      gap: '8px',
      flexWrap: 'wrap'
    }}>
      <button
        onClick={handleSalveaza}
        style={{
          flex: '1',
          minWidth: '140px',
          padding: '8px 12px',
          backgroundColor: '#487f54ff',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: 'bold',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          boxShadow: '0 2px 6px rgba(40, 167, 69, 0.3)'
        }}
        onMouseEnter={(e) => {
          e.target.style.backgroundColor = '#218838';
          e.target.style.transform = 'translateY(-1px)';
        }}
        onMouseLeave={(e) => {
          e.target.style.backgroundColor = '#487f54ff';
          e.target.style.transform = 'translateY(0)';
        }}
      >
        Salvează
      </button>
      
      <button
        onClick={handleRegenerareDirecta}
        style={{
          flex: '1',
          minWidth: '140px',
          padding: '8px 12px',
          backgroundColor: '#d9c486ff',
          color: '#212529',
          border: 'none',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: 'bold',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          boxShadow: '0 2px 6px rgba(255, 193, 7, 0.3)'
        }}
        onMouseEnter={(e) => {
          e.target.style.backgroundColor = '#e0a800';
          e.target.style.transform = 'translateY(-1px)';
        }}
        onMouseLeave={(e) => {
          e.target.style.backgroundColor = '#d9c486ff';
          e.target.style.transform = 'translateY(0)';
        }}
      >
        Regenerează
      </button>
      
      <button
        onClick={handleRegenerare}
        style={{
          flex: '1',
          minWidth: '140px',
          padding: '8px 12px',
          backgroundColor: '#6c757d',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: 'bold',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          boxShadow: '0 2px 6px rgba(108, 117, 125, 0.3)'
        }}
        onMouseEnter={(e) => {
          e.target.style.backgroundColor = '#5a6268';
          e.target.style.transform = 'translateY(-1px)';
        }}
        onMouseLeave={(e) => {
          e.target.style.backgroundColor = '#6c757d';
          e.target.style.transform = 'translateY(0)';
        }}
      >
        Modifică
      </button>
    </div>
  </div>

  {/* ✅ CHENAR SEPARAT PENTRU OBIECTIVE TRASEU - CAROUSEL */}
  <div style={{
    backgroundColor: 'white',
    borderRadius: '15px',
    padding: '20px',
    boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e9ecef',
    flex: '1', // Ocupă spațiul rămas
    minHeight: '230px'
  }}>
    <h3 style={{ 
      margin: '0 0 15px 0',
      color: '#495057',
      fontSize: '1.2rem',
      fontWeight: '600',
      textAlign: 'center',
      borderBottom: '2px solid #000000ff',
      paddingBottom: '8px'
    }}>
      Obiective de vizitat ({currentObjectiveIndex + 1}/{traseu.length})
    </h3>
    
    <div style={{
      position: 'relative',
      backgroundColor: '#f8f9fa',
      border: '1px solid #dee2e6',
      borderRadius: '12px',
      padding: '15px',
      minHeight: '150px',
      overflow: 'hidden'
    }}>
      {/* BUTON STÂNGA */}
      {traseu.length > 1 && (
        <button
          onClick={prevObjective}
          style={{
            position: 'absolute',
            left: '8px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: '#161e44',
            color: 'white',
            border: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(0, 123, 255, 0.3)',
            transition: 'all 0.3s ease',
            zIndex: 10
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#0056b3';
            e.target.style.transform = 'translateY(-50%) scale(1.1)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#161e44';
            e.target.style.transform = 'translateY(-50%) scale(1)';
          }}
        >
          ←
        </button>
      )}

      {/* BUTON DREAPTA */}
      {traseu.length > 1 && (
        <button
          onClick={nextObjective}
          style={{
            position: 'absolute',
            right: '8px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: '#264a1c',
            color: 'white',
            border: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(0, 123, 255, 0.3)',
            transition: 'all 0.3s ease',
            zIndex: 10
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = 'rgba(56, 121, 78, 1)';
            e.target.style.transform = 'translateY(-50%) scale(1.1)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#264a1c';
            e.target.style.transform = 'translateY(-50%) scale(1)';
          }}
        >
          →
        </button>
      )}

      {/* CONȚINUTUL OBIECTIVULUI CURENT */}
      {traseu.length > 0 && traseu[currentObjectiveIndex] && (
        <div style={{
          padding: '0 45px', // Spațiu pentru butoane
          animation: 'fadeIn 0.3s ease',
          textAlign: 'center'
        }}>
          {/* HEADER COMPACT */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
            <div style={{
              backgroundColor: '#5b7a65ff',
              color: 'white',
              borderRadius: '50%',
              width: '28px',
              height: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              fontWeight: 'bold',
              marginRight: '10px'
            }}>
              {currentObjectiveIndex + 1}
            </div>
            <h5 style={{ 
              margin: 0, 
              fontSize: '16px', 
              fontWeight: 'bold',
              color: '#333'
            }}>
              {traseu[currentObjectiveIndex].denumire_locatie || 'Locație necunoscută'}
            </h5>
          </div>
          
          {/* INFO COMPACT ÎN GRID */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            fontSize: '11px'
          }}>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontWeight: 'bold', color: '#495057' }}>📍 Tip</span>
              <br />
              <span>{traseu[currentObjectiveIndex].tip}</span>
            </div>
            
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontWeight: 'bold', color: '#495057' }}>⭐ Scor</span>
              <br />
              <span>{traseu[currentObjectiveIndex].scor}/5</span>
            </div>
            
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontWeight: 'bold', color: '#495057' }}>💰 Preț</span>
              <br />
              {traseu[currentObjectiveIndex].pret_acces && parseFloat(traseu[currentObjectiveIndex].pret_acces) > 0 ? (
                <span style={{ color: '#007bff', fontWeight: 'bold' }}>
                  {traseu[currentObjectiveIndex].pret_acces} RON
                </span>
              ) : (
                <span style={{ color: '#28a745', fontWeight: 'bold' }}>
                  Gratuit
                </span>
              )}
            </div>
          </div>

          {/* INDICATORI DE POZIȚIE (DOTS) */}
          {traseu.length > 1 && (
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '4px',
              marginTop: '12px'
            }}>
              {traseu.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentObjectiveIndex(index)}
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    border: 'none',
                    backgroundColor: index === currentObjectiveIndex ? '#5b7a65ff' : '#dee2e6',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* MESAJ DACĂ NU SUNT OBIECTIVE */}
      {traseu.length === 0 && (
        <div style={{
          textAlign: 'center',
          color: '#6c757d',
          padding: '20px'
        }}>
          <p style={{ margin: 0, fontSize: '14px' }}>
            📍 Nu există obiective în acest traseu
          </p>
        </div>
      )}
    </div>
  </div>
</div>
      </div>
    </div>
  );
}