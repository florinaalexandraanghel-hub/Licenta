import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useBackground } from "./Background";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix pentru marker-ele Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

// Creăm iconuri custom pentru diferite statusuri
const createCustomIcon = (color) => {
  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

const iconVizitat = createCustomIcon('green');
const iconNedefinit = createCustomIcon('blue');

function Profil() {
  // ===== TOATE HOOK-URILE DECLARATE LA ÎNCEPUT - ORDINE FIXĂ =====
  const { isStaticBackground, toggleBackground } = useBackground();
  const [user, setUser] = useState(null);
  const [recomandari, setRecomandari] = useState([]);
  const [locuriVizitate, setLocuriVizitate] = useState([]);
  const [locatiiTrasee, setLocatiiTrasee] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [descrierePersonalizata, setDescrierePersonalizata] = useState('');
  const [generandDescriere, setGenerandDescriere] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [algorithmType, setAlgorithmType] = useState('hybrid');
  
  // ===== HOOK-URI PENTRU MODAL =====
  const [modalDeschis, setModalDeschis] = useState(false);
  const [regiuni, setRegiuni] = useState([]);
  const [judete, setJudete] = useState([]);
  const [localitati, setLocalitati] = useState([]);
  const [obiective, setObiective] = useState([]);
  const [formData, setFormData] = useState({
    regiune: '',
    judet: '',
    localitate: '',
    obiectiv: ''
  });
  const [loadingModal, setLoadingModal] = useState(false);
  const [adaugandLocatie, setAdaugandLocatie] = useState(false);
  const [ratingLocatieVizitata, setRatingLocatieVizitata] = useState(null);

  
  // ===== REFS ȘI NAVIGATE - DOAR O SINGURĂ DATĂ =====
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // ===== FUNCȚII (DECLARATE ÎNAINTE DE useEffect) =====
  const fetchLocuriVizitate = async (email) => {
    try {
      console.log("📍 Fetch locuri vizitate pentru:", email);
      const token = localStorage.getItem("token");
      
      const response = await fetch(`http://localhost:5000/api/profil/locuri?email=${encodeURIComponent(email)}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const data = await response.json();
      console.log("✅ Locuri vizitate primite:", data);
      setLocuriVizitate(data);
    } catch (error) {
      console.error("❌ Eroare la locuri vizitate:", error);
      setLocuriVizitate([]);
    }
  };

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/profil/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      if (data.user) {
        setUser(data.user);
        localStorage.setItem("user", JSON.stringify(data.user));
      }
    } catch (error) {
      console.error("❌ Eroare la fetch profil:", error);
    }
  };
const fetchRecomandari = async (email) => {
  try {
    console.log("💡 === FETCH RECOMANDĂRI CU POZE LUNII ===");
    console.log("Email:", email);
    console.log("Algorithm:", algorithmType);
    
    const token = localStorage.getItem("token");
    console.log("Token exists:", !!token);
    
    if (!token) {
      console.error("❌ Nu există token de autentificare");
      setRecomandari([]);
      return;
    }
    
    // ✅ URL actualizat cu parametrii corecți
    const url = `http://localhost:5000/api/profil/recomandari?algorithm=${algorithmType}&limit=12`;
    console.log("📡 URL request:", url);
    
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    
    console.log("📡 Response received:");
    console.log("  - Status:", response.status);
    console.log("  - OK:", response.ok);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Response not OK:");
      console.error("  - Status:", response.status);
      console.error("  - Error text:", errorText);
      
      // ✅ Gestionare specifică pentru diferite erori
      if (response.status === 401) {
        console.error("🔐 Token expirat sau invalid");
        // Poți redirecta către login aici
        // navigate('/login');
        return;
      } else if (response.status === 404) {
        console.error("🔍 Endpoint nu există - verifică routes");
        throw new Error("Endpoint-ul pentru recomandări nu există");
      } else if (response.status === 500) {
        console.error("🔥 Eroare server - verifică backend logs");
        throw new Error("Eroare server - încearcă din nou mai târziu");
      }
      
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    // ✅ Parsează direct JSON (mai simplu decât text apoi JSON)
    const data = await response.json();
    console.log("✅ JSON parsed successfully:", data);
    
    // ✅ Validare structură de date îmbunătățită
    if (data.success === true && Array.isArray(data.recomandari)) {
      console.log("✅ Format nou detectat (cu success flag):");
      console.log(`  - ${data.recomandari.length} recomandări`);
      console.log(`  - ${data.metadata?.photos_found || 0} cu poze`);
      console.log("  - Algorithm folosit:", data.metadata?.algorithm_used);
      
      // ✅ Log pentru fiecare recomandare cu poză
      data.recomandari.forEach((rec, index) => {
        if (rec.poza_lunii) {
          console.log(`📸 Recomandarea ${index + 1} (${rec.nume}) are poza lunii:`, {
            fotograf: rec.poza_lunii.fotograf?.nume,
            voturi_luna: rec.poza_lunii.voturi_luna,
            tip: rec.poza_lunii.tip
          });
        } else {
          console.log(`📷 Recomandarea ${index + 1} (${rec.nume}) fără poză`);
        }
      });
      
      setRecomandari(data.recomandari);
      console.log("✅ Recomandări setate în state cu succes");
      
    } else if (Array.isArray(data)) {
      console.log("✅ Format vechi detectat (array direct):");
      console.log(`  - Array cu ${data.length} elemente`);
      
      setRecomandari(data);
      console.log("✅ Recomandări setate în state (format vechi)");
      
    } else if (data.recomandari && Array.isArray(data.recomandari)) {
      console.log("🔄 Format mixt - folosesc câmpul recomandari:");
      console.log(`  - ${data.recomandari.length} recomandări`);
      
      setRecomandari(data.recomandari);
      console.log("✅ Recomandări setate din câmpul recomandari");
      
    } else {
      console.warn("⚠️ Format nerecunoscut de date:");
      console.warn("  - Data type:", typeof data);
      console.warn("  - Keys:", Object.keys(data));
      console.warn("  - Data structure:", data);
      
      // ✅ Fallback mai robust
      setRecomandari([]);
      console.warn("❌ Setez array gol din cauza formatului nerecunoscut");
    }
    
  } catch (error) {
    console.error("❌ === EROARE FETCH RECOMANDĂRI ===");
    console.error("Error type:", error.constructor.name);
    console.error("Error message:", error.message);
    
    // ✅ Gestionare specifică pentru tipuri de erori
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      console.error("🌐 Eroare de conexiune - server-ul nu răspunde");
      alert("Nu pot să mă conectez la server. Verifică dacă server-ul rulează pe portul 5000.");
    } else if (error.name === 'SyntaxError') {
      console.error("📄 Server-ul nu returnează JSON valid");
      alert("Server-ul returnează date invalide. Verifică logs-urile server-ului.");
    } else {
      console.error("🔥 Eroare generală:", error.stack);
      
      // ✅ Afișează alert doar în development
      if (process.env.NODE_ENV === 'development') {
        alert(`DEBUG ERROR:\n${error.message}\n\nCheck console for details`);
      }
    }
    
    // ✅ Setează array gol în caz de eroare
    setRecomandari([]);
  }
};


  const fetchLocatiiDinTrasee = async (email) => {
    try {
      console.log("🗺️ Fetch locații din trasee pentru:", email);
      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/profil/trasee-locatii?email=${encodeURIComponent(email)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log("✅ Locații din trasee primite:", data);
      setLocatiiTrasee(data);
    } catch (error) {
      console.error("❌ Eroare la locațiile din trasee:", error);
      setLocatiiTrasee([]);
    }
  };

  // ===== FUNCȚIA PENTRU MARCAREA STATUSULUI =====
  const marcheazaStatus = async (idLocatie, status, idTraseu) => {
    try {
      console.log(`🏷️ Încercare de marcare locația ${idLocatie} ca ${status}, traseu: ${idTraseu}`);
      
      // Confirmă înainte de a ignora
      if (status === 'nevizitat' && !window.confirm('Sigur vrei să marchezi această locație ca ignorată? Va dispărea de pe hartă.')) {
        return;
      }

      const token = localStorage.getItem("token");
      
      const response = await fetch('http://localhost:5000/api/profil/marcheaza-vizitat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id_locatie: idLocatie,
          status: status,
          id_traseu: idTraseu
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Răspuns server ${response.status}:`, errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Status actualizat:', result);

      // ACTUALIZEAZĂ UI-ul LOCAL
      if (result.shouldRemoveFromMap) {
        // Elimină locația din lista afișată
        setLocatiiTrasee(prev => {
          const updated = prev.filter(loc => loc.id_locatie !== idLocatie);
          console.log(`🗑️ Locația ${idLocatie} eliminată de pe hartă. Rămas: ${updated.length}`);
          return updated;
        });
      } else {
        // Actualizează statusul locației în listă
        setLocatiiTrasee(prev => 
          prev.map(loc => 
            loc.id_locatie === idLocatie 
              ? { 
                  ...loc, 
                  status_vizita: status, 
                  data_vizita: status === 'vizitat' ? new Date().toISOString() : null 
                }
              : loc
          )
        );

        if (status === 'vizitat' && !result.shouldRemoveFromMap) {
  setRatingLocatieVizitata(idLocatie);
}

        console.log(`✅ Status locației ${idLocatie} actualizat la ${status}`);
      }

      // Reîncarcă lista de locuri vizitate pentru statistici
      if (user && user.email) {
        await fetchLocuriVizitate(user.email);
      }

    } catch (error) {
      console.error('❌ Eroare la marcarea statusului:', error);
      alert(`Eroare la actualizarea statusului: ${error.message}`);
    }
    
  };
  const RatingStarsComponent = ({ idLocatie, onRated }) => {
  const [selected, setSelected] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const trimiteRating = async (nota) => {
    try {
      setSubmitting(true);
      const token = localStorage.getItem("token");

      const response = await fetch('http://localhost:5000/api/profil/salveaza-rating', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id_locatie: idLocatie,
          rating: nota,
        }),
      });

      if (!response.ok) {
        throw new Error("Eroare la trimiterea ratingului");
      }

      alert("⭐ Mulțumim pentru feedback!");
      onRated(); // închide stelele
    } catch (err) {
      alert("Eroare la salvare rating");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '10px' }}>
      <p style={{ fontSize: '12px' }}>Cum ți s-a părut locul?</p>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          style={{
            fontSize: '22px',
            cursor: 'pointer',
            color: selected >= star ? '#ffc107' : '#ccc',
            transition: 'color 0.2s',
          }}
          onClick={() => {
            setSelected(star);
            trimiteRating(star);
          }}
        >
          ★
        </span>
      ))}
      {submitting && <p style={{ fontSize: '10px' }}>Se trimite...</p>}
    </div>
  );
};


  // ===== FUNCȚIA PENTRU UPLOAD FOTOGRAFIE =====
  // ===== ÎNLOCUIEȘTE FUNCȚIA handleUploadFotografie DIN Profil.jsx =====

const handleUploadFotografie = async (idLocatie, event) => {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Te rog să selectezi o imagine validă.');
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert('Imaginea este prea mare. Dimensiunea maximă este 5MB.');
    return;
  }

  // ✅ ÎNTREABĂ UTILIZATORUL DACĂ VREA SĂ PARTICIPE LA CONCURS
  const acordConcurs = window.confirm(
    'Vrei ca această fotografie să participe la concursul de fotografii? 📸🏆\n\n' +
    '✅ DA - Fotografia va fi vizibilă și în concurs\n' +
    '❌ NU - Fotografia rămâne doar în profilul tău personal\n\n' +
    'Poți schimba decizia oricând încărcând o nouă fotografie.'
  );

  setUploadingFoto(true);

  try {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64String = e.target.result;
      const token = localStorage.getItem("token");

      console.log(`📸 Upload fotografie pentru locația ${idLocatie}`);
      console.log(`🏆 Acord concurs: ${acordConcurs ? 'DA' : 'NU'}`);

      const response = await fetch('http://localhost:5000/api/profil/upload-fotografie', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id_locatie: idLocatie,
          fotografie_base64: base64String,
          acord_concurs: acordConcurs // ✅ TRIMITE ACORDUL PENTRU CONCURS
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Eroare upload ${response.status}:`, errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('✅ Fotografia încărcată:', result);

      // Actualizează starea locală
      setLocatiiTrasee(prev => 
        prev.map(loc => 
          loc.id_locatie === idLocatie 
            ? { 
                ...loc, 
                status_vizita: 'vizitat', 
                data_vizita: new Date().toISOString(), 
                poza_obiectiv: base64String 
              }
            : loc
        )
      );

      // Reîncarcă lista de locuri vizitate
      if (user && user.email) {
        await fetchLocuriVizitate(user.email);
      }

      // ✅ MESAJ PERSONALIZAT BAZAT PE PARTICIPAREA LA CONCURS
      if (result.concurs?.participare) {
        alert(`✅ Fotografia încărcată cu succes!\n\n🏆 ${result.concurs.mesaj}`);
      } else {
        alert('✅ Fotografia a fost încărcată cu succes!');
      }

      setRatingLocatieVizitata(idLocatie);
    };

    reader.readAsDataURL(file);
  } catch (error) {
    console.error('❌ Eroare la încărcarea fotografiei:', error);
    alert(`Eroare la încărcarea fotografiei: ${error.message}`);
  } finally {
    setUploadingFoto(false);
  }

  
};

  // ===== FUNCȚII PENTRU MODAL =====
  const deschideModal = async () => {
    setModalDeschis(true);
    await fetchRegiuni();
  };

  const inchideModal = () => {
    setModalDeschis(false);
    setFormData({ regiune: '', judet: '', localitate: '', obiectiv: '' });
    setRegiuni([]);
    setJudete([]);
    setLocalitati([]);
    setObiective([]);
  };

  const fetchRegiuni = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch('http://localhost:5000/api/profil/regiuni', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setRegiuni(data);
      }
    } catch (error) {
      console.error('❌ Eroare la fetch regiuni:', error);
    }
  };

  const fetchJudete = async (regiune) => {
    try {
      const token = localStorage.getItem("token");
      const url = regiune 
        ? `http://localhost:5000/api/profil/judete?regiune=${encodeURIComponent(regiune)}`
        : 'http://localhost:5000/api/profil/judete';
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setJudete(data);
      }
    } catch (error) {
      console.error('❌ Eroare la fetch județe:', error);
    }
  };

  const fetchLocalitati = async (judet) => {
    try {
      const token = localStorage.getItem("token");
      const url = judet 
        ? `http://localhost:5000/api/profil/localitati?judet=${encodeURIComponent(judet)}`
        : 'http://localhost:5000/api/profil/localitati';
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setLocalitati(data);
      }
    } catch (error) {
      console.error('❌ Eroare la fetch localități:', error);
    }
  };

  const fetchObiective = async (localitate, judet) => {
    try {
      const token = localStorage.getItem("token");
      let url = 'http://localhost:5000/api/profil/obiective?';
      if (localitate) url += `oras_localitate=${encodeURIComponent(localitate)}&`;
      if (judet) url += `judet=${encodeURIComponent(judet)}`;
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setObiective(data);
      }
    } catch (error) {
      console.error('❌ Eroare la fetch obiective:', error);
    }
  };

  const handleFormChange = async (field, value) => {
    const newFormData = { ...formData, [field]: value };
    
    // Resetează câmpurile dependente
    if (field === 'regiune') {
      newFormData.judet = '';
      newFormData.localitate = '';
      newFormData.obiectiv = '';
      setJudete([]);
      setLocalitati([]);
      setObiective([]);
      if (value) await fetchJudete(value);
    } else if (field === 'judet') {
      newFormData.localitate = '';
      newFormData.obiectiv = '';
      setLocalitati([]);
      setObiective([]);
      if (value) await fetchLocalitati(value);
    } else if (field === 'localitate') {
      newFormData.obiectiv = '';
      setObiective([]);
      if (value) await fetchObiective(value, newFormData.judet);
    }
    
    setFormData(newFormData);
  };

  const adaugaLocatieManuala = async () => {
    const obiectivSelectat = obiective.find(obj => obj.nume === formData.obiectiv);
    
    if (!obiectivSelectat) {
      alert('Te rog să selectezi un obiectiv turistic valid.');
      return;
    }
    
    setAdaugandLocatie(true);
    
    try {
      const token = localStorage.getItem("token");
      const response = await fetch('http://localhost:5000/api/profil/adauga-locatie-manuala', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          id_locatie: obiectivSelectat.id_locatie
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Eroare la adăugarea locației');
      }
      
      const result = await response.json();
      console.log('✅ Locație adăugată manual:', result);
      
      // Reîncarcă datele
      if (user && user.email) {
        await Promise.all([
          fetchLocuriVizitate(user.email),
          fetchLocatiiDinTrasee(user.email)
        ]);
      }
      
      alert('Locația a fost adăugată cu succes!');
      inchideModal();
      
    } catch (error) {
      console.error('❌ Eroare la adăugarea locației:', error);
      alert(`Eroare: ${error.message}`);
    } finally {
      setAdaugandLocatie(false);
    }
  };

  // ===== ALTE FUNCȚII =====
  const genereazaDescrierePersonalizata = async () => {
    if (generandDescriere) return;
    
    setGenerandDescriere(true);
    
    try {
      const token = localStorage.getItem("token");
      
      const response = await fetch('http://localhost:5000/api/profil/genereaza-descriere', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: user.email
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setDescrierePersonalizata(data.descriere);
        console.log('✅ Descriere generată:', data);
      } else {
        throw new Error(data.message || 'Eroare la generarea descrierii');
      }
      
    } catch (error) {
      console.error('❌ Eroare la generarea descrierii:', error);
      
      // Fallback local
      setDescrierePersonalizata(
        locuriVizitate.length > 0 
          ? `Călător pasionat cu ${locuriVizitate.length} locuri explorate în România. În căutarea constantă de noi experiențe și aventuri.`
          : 'Abia începi aventura în descoperirea României. Fiecare călătorie îți va contura personalitatea de explorator.'
      );
      
      console.warn('Nu s-a putut genera descrierea cu AI. Am folosit o descriere simplă.');
    } finally {
      setGenerandDescriere(false);
    }
  };

  const handleUploadAvatar = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Te rog să selectezi o imagine validă.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Imaginea este prea mare. Dimensiunea maximă este 2MB.');
      return;
    }

    setUploadingAvatar(true);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64String = e.target.result;

        const token = localStorage.getItem("token");
        console.log("📤 Trimit avatar:", base64String.slice(0, 100) + '...');
        console.log("🔐 Token:", token);

        const response = await fetch('http://localhost:5000/api/profil/upload-avatar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            avatar: base64String
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error('❌ Eroare server:', errorData);
          throw new Error(errorData.message || 'Eroare la salvarea avatar-ului');
        }

        const result = await response.json();
        console.log('✅ Avatar salvat:', result);

        const updatedUser = { ...user, avatar: base64String };
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));

        alert('Avatar actualizat cu succes!');
      };

      reader.readAsDataURL(file);
    } catch (error) {
      console.error('❌ Eroare în try/catch:', error);
      alert(`Eroare: ${error.message}`);
    } finally {
      setUploadingAvatar(false);
    }
  };

  // ===== COMPONENTA MODAL =====
  const ModalAdaugareLocatie = () => {
    if (!modalDeschis) return null;
    
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '30px',
          borderRadius: '12px',
          width: '400px',
          maxWidth: '90vw',
          maxHeight: '80vh',
          overflowY: 'auto',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
            <h3 style={{ margin: 0, color: '#333' }}>📍 Adaugă locație vizitată</h3>
            <button
              onClick={inchideModal}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '24px',
                cursor: 'pointer',
                color: '#666'
              }}
            >
              ×
            </button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Regiune */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
                Regiune:
              </label>
              <select
                value={formData.regiune}
                onChange={(e) => handleFormChange('regiune', e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '14px'
                }}
              >
                <option value="">Selectează regiunea...</option>
                {regiuni.map(regiune => (
                  <option key={regiune} value={regiune}>{regiune}</option>
                ))}
              </select>
            </div>
            
            {/* Județ */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
                Județ:
              </label>
              <select
                value={formData.judet}
                onChange={(e) => handleFormChange('judet', e.target.value)}
                disabled={!formData.regiune}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '14px',
                  backgroundColor: !formData.regiune ? '#f8f9fa' : 'white'
                }}
              >
                <option value="">Selectează județul...</option>
                {judete.map(judet => (
                  <option key={judet} value={judet}>{judet}</option>
                ))}
              </select>
            </div>
            
            {/* Localitate */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
                Localitate/Oraș:
              </label>
              <select
                value={formData.localitate}
                onChange={(e) => handleFormChange('localitate', e.target.value)}
                disabled={!formData.judet}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '14px',
                  backgroundColor: !formData.judet ? '#f8f9fa' : 'white'
                }}
              >
                <option value="">Selectează localitatea...</option>
                {localitati.map(localitate => (
                  <option key={localitate} value={localitate}>{localitate}</option>
                ))}
              </select>
            </div>
            
            {/* Obiectiv turistic */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
                Obiectiv turistic:
              </label>
              <select
                value={formData.obiectiv}
                onChange={(e) => handleFormChange('obiectiv', e.target.value)}
                disabled={!formData.localitate}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '14px',
                  backgroundColor: !formData.localitate ? '#f8f9fa' : 'white'
                }}
              >
                <option value="">Selectează obiectivul...</option>
                {obiective.map(obiectiv => (
                  <option key={obiectiv.id_locatie} value={obiectiv.nume}>
                    {obiectiv.nume} ({obiectiv.tip})
                  </option>
                ))}
              </select>
            </div>
            
            {/* Butoane */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
              <button
                onClick={inchideModal}
                style={{
                  flex: 1,
                  padding: '12px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Anulează
              </button>
              <button
                onClick={adaugaLocatieManuala}
                disabled={!formData.obiectiv || adaugandLocatie}
                style={{
                  flex: 1,
                  padding: '12px',
                  backgroundColor: !formData.obiectiv || adaugandLocatie ? '#ccc' : '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: !formData.obiectiv || adaugandLocatie ? 'not-allowed' : 'pointer',
                  fontSize: '14px'
                }}
              >
                {adaugandLocatie ? '⏳ Se salvează...' : '✅ Înregistrează locația'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ===== EFFECT-URI =====
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    
    console.log("storedUser:", storedUser);
    console.log("token:", token ? "prezent" : "lipsă");

    if (!storedUser || !token) {
      console.log("User sau token lipsă. Redirecționez spre /");
      navigate("/");
      return;
    }

    let parsedUser;
    try {
      parsedUser = JSON.parse(storedUser);
    } catch (e) {
      console.error("Eroare la parsarea userului:", e);
      navigate("/");
      return;
    }

    console.log("User din localStorage:", parsedUser);
    setUser(parsedUser);

    const email = parsedUser.email || "test@example.com";
    console.log("Folosesc email-ul:", email);

    Promise.all([
      fetchProfile(),
      fetchLocuriVizitate(email),
      fetchRecomandari(email),
      fetchLocatiiDinTrasee(email)
    ]).finally(() => {
      setLoading(false);
    });
  }, [navigate]);

  // Generează automat descrierea după încărcarea datelor
  useEffect(() => {
    if (locuriVizitate.length > 0 && !descrierePersonalizata && !generandDescriere) {
      setTimeout(() => {
        genereazaDescrierePersonalizata();
      }, 2000);
    }
  }, [locuriVizitate, descrierePersonalizata, generandDescriere]);

  // ===== FUNCȚIA PENTRU CALCULAREA STATUSURILOR BUTOANELOR =====
  const getStatusuriButoane = (loc) => {
    const acum = new Date();
    let dataFinalizare = new Date(loc.data_traseu);
    
    // Asigură-te că data_traseu este validă
    if (isNaN(dataFinalizare.getTime()) || !loc.data_traseu) {
      console.warn(`Locația ${loc.nume} nu are data_traseu validă:`, loc.data_traseu);
      dataFinalizare = new Date(); // Default la azi dacă nu avem dată
    }

    const diferentaZile = Math.floor((acum - dataFinalizare) / (1000 * 60 * 60 * 24));
    
    // Logica conform cerințelor tale:
    return {
      esteFinalizat: diferentaZile >= 0, // Traseul s-a terminat
      zileDeLaFinalizare: diferentaZile,
      arataButoaneStatus: diferentaZile >= 0 && diferentaZile <= 5, // Între 0-5 zile
      arataButoaneComplete: diferentaZile > 5, // Peste 5 zile
      poateAdaugaFotografie: diferentaZile >= 0 && diferentaZile <= 5, // Doar primele 5 zile
      statusFinal: loc.status_vizita && diferentaZile > 5 // Statusul e final după 5 zile
    };
  };

  // ===== LOADING ȘI VALIDĂRI =====
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Se încarcă profilul...</p>
      </div>
    );
  }

  if (!user) {
    return <p>Nu s-au putut încărca datele utilizatorului.</p>;
  }

  // Calculează centrul hărții și filtrează locațiile
  const locatiiVizibile = locatiiTrasee.filter(loc => loc.status_vizita !== 'nevizitat');
  let mapCenter = [45.9432, 24.9668];
  if (locatiiVizibile.length > 0) {
    const firstLocation = locatiiVizibile[0];
    if (firstLocation.lat && firstLocation.lng) {
      mapCenter = [parseFloat(firstLocation.lat), parseFloat(firstLocation.lng)];
    }
  }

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


    {/* ✅ BUTON ÎNAPOI ÎN COLȚUL DIN STÂNGA SUS */}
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
   
  <div style={{ position: 'relative' }}>  
    <div style={{ 
      maxWidth: '1200px', 
      margin: '0 auto', 
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      {/* Header cu layout în două coloane */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 2fr', 
        gap: '20px', 
        marginBottom: '20px' 
      }}>
        {/* Panoul stâng - Datele utilizatorului */}
        <div style={{
          backgroundColor: '#f8f9fa',
          padding: '30px',
          borderRadius: '12px',
          border: '1px solid #e9ecef',
          textAlign: 'center',
          height: 'fit-content'
        }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: '20px' }}>
            <img 
              src={user.avatar || "/default-avatar.png"} 
              alt="Avatar" 
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '4px solid #007bff',
                cursor: 'pointer'
              }}
              onClick={() => fileInputRef.current?.click()}
            />
            {uploadingAvatar && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                backgroundColor: 'rgba(0,0,0,0.7)',
                color: 'white',
                padding: '5px 10px',
                borderRadius: '15px',
                fontSize: '12px'
              }}>
                Se încarcă...
              </div>
            )}
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadAvatar}
            style={{ display: 'none' }}
          />
          
          <h2 style={{ margin: '0 0 10px 0', color: '#333' }}>
            {user.nume} {user.prenume}
          </h2>
          <p style={{ margin: '0 0 15px 0', color: '#666', fontSize: '14px' }}>
            mail: {user.email}
          </p>
          <p style={{ margin: '0 0 15px 0', color: '#666', fontSize: '14px' }}>
            <strong>Puncte totale: </strong> {user.puncte}
          </p>
          <p style={{ margin: '0 0 15px 0', color: '#666', fontSize: '14px' }}>
            <strong>Puncte în prezent: </strong>{user.puncte_actualizate}
          </p>
        </div>

        {/* Panoul drept - Harta */}
        <div style={{
          backgroundColor: '#f8f9fa',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid #e9ecef'
        }}>
          <h3 style={{ margin: '0 0 15px 0', color: '#333' }}>
            Locațiile tale ({locatiiVizibile.length})
          </h3>
          
          {locatiiVizibile.length > 0 ? (
            <MapContainer 
              center={mapCenter} 
              zoom={locatiiVizibile.length === 1 ? 12 : 6} 
              style={{ height: "350px", width: "100%", borderRadius: '8px' }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {locatiiVizibile.map((loc, index) => {
                if (!loc.lat || !loc.lng || isNaN(parseFloat(loc.lat)) || isNaN(parseFloat(loc.lng))) {
                  return null;
                }

                return (
                  <Marker 
                    key={`${loc.id_locatie}-${index}`} 
                    position={[parseFloat(loc.lat), parseFloat(loc.lng)]}
                    icon={loc.status_vizita === 'vizitat' ? iconVizitat : iconNedefinit}
                  >
                    <Popup maxWidth={350}>
                      <div style={{ minWidth: '280px' }}>
                        {/* Fotografia */}
                        {loc.poza_obiectiv && loc.status_vizita === 'vizitat' && (
                          <div style={{ marginBottom: '15px', textAlign: 'center' }}>
                            <img 
                              src={loc.poza_obiectiv} 
                              alt="Fotografie locație" 
                              style={{ 
                                width: '100%', 
                                maxHeight: '150px', 
                                objectFit: 'cover', 
                                borderRadius: '8px',
                                border: '2px solid #28a745'
                              }} 
                            />
                          </div>
                        )}

                        {/* Info despre locație */}
                        <div style={{ marginBottom: '15px' }}>
                          <strong style={{ fontSize: '16px', color: '#333' }}>{loc.nume}</strong><br />
                          <span style={{ color: '#666', fontSize: '14px' }}>
                            📍 {loc.oras_localitate}, {loc.judet}
                          </span><br />
                          <span style={{ color: '#666', fontSize: '14px' }}>
                            🌍 {loc.regiune} • {loc.tip}
                          </span><br />
                          {loc.data_traseu && (
                            <>
                              <span style={{ color: '#666', fontSize: '12px' }}>
                                📅 Traseu finalizat: {new Date(loc.data_traseu).toLocaleDateString('ro-RO')}
                              </span>
                              <br />
                            </>
                          )}
                          {loc.id_traseu && (
                            <span style={{ color: '#666', fontSize: '12px' }}>
                              🆔 Traseu ID: {loc.id_traseu}
                            </span>
                          )}
                        </div>

                        {/* Status actual */}
                        <div style={{ 
                          marginBottom: '15px', 
                          padding: '8px', 
                          borderRadius: '4px', 
                          backgroundColor: loc.status_vizita === 'vizitat' ? '#d4edda' : '#f8f9fa'
                        }}>
                          <span style={{ 
                            fontSize: '14px', 
                            fontWeight: 'bold',
                            color: loc.status_vizita === 'vizitat' ? '#155724' : '#6c757d'
                          }}>
                            Status: {loc.status_vizita === 'vizitat' ? '✅ Vizitat' : '❓ Planificat'}
                          </span>
                        </div>
                        
                        {ratingLocatieVizitata === loc.id_locatie && (
                          <RatingStarsComponent
                            idLocatie={loc.id_locatie}
                            onRated={() => setRatingLocatieVizitata(null)}
                          />
                        )}

                        {/* LOGICA PENTRU BUTOANE - doar pentru locațiile din trasee */}
                        {loc.data_traseu ? (() => {
                          console.log(`🔍 Debug locația ${loc.nume}:`, {
                            status_vizita: loc.status_vizita,
                            status_final: loc.status_final,
                            ignorat_global: loc.ignorat_global,
                            ignorat_in_traseu: loc.ignorat_in_traseu,
                            poate_marca_status: loc.poate_marca_status,
                            arata_butoane: loc.arata_butoane,
                            zile_de_la_finalizare: loc.zile_de_la_finalizare,
                            in_perioada_gratie: loc.in_perioada_gratie,
                            dupa_perioada_gratie: loc.dupa_perioada_gratie
                          });
                          
                          // ÎNAINTE DE FINALIZAREA TRASEULUI - nu afișa butoane
                          if (!loc.este_finalizat) {
                            return (
                              <div style={{ 
                                padding: '10px', 
                                backgroundColor: '#fff3cd', 
                                borderRadius: '4px',
                                textAlign: 'center',
                                fontSize: '12px',
                                color: '#856404'
                              }}>
                                ⏳ Traseul nu s-a finalizat încă.<br />
                                Butoanele vor apărea pe {new Date(loc.data_traseu).toLocaleDateString('ro-RO')}
                              </div>
                            );
                          }

                          // ✅ VERIFICARE PRECISĂ A STATUSULUI MARCAT
                          const esteVizitat = loc.status_vizita === 'vizitat';
                          const esteIgnorat = loc.ignorat_in_traseu !== null || loc.ignorat_global !== null;
                          const aMarcat = esteVizitat || esteIgnorat;
                          
                          console.log(`🔍 Status detection pentru ${loc.nume}:`, {
                            esteVizitat,
                            esteIgnorat, 
                            aMarcat,
                            status_vizita: loc.status_vizita
                          });

                          // ✅ UTILIZATORUL A MARCAT DEJA STATUSUL - afișează status final
                          if (aMarcat) {
                            let statusText, backgroundColor, textColor;
                            
                            if (esteVizitat) {
                              statusText = '✅ Marcat ca vizitat';
                              backgroundColor = '#d4edda';
                              textColor = '#155724';
                            } else if (esteIgnorat) {
                              statusText = '❌ Marcat ca ignorat';
                              backgroundColor = '#f8d7da';
                              textColor = '#721c24';
                            } else {
                              // Fallback - nu ar trebui să ajungă aici
                              statusText = '❓ Status neclar';
                              backgroundColor = '#f8f9fa';
                              textColor = '#6c757d';
                            }
                            
                            return (
                              <div style={{ 
                                padding: '10px', 
                                backgroundColor: backgroundColor,
                                borderRadius: '4px',
                                textAlign: 'center',
                                fontSize: '12px',
                                color: textColor
                              }}>
                                {statusText}
                              </div>
                            );
                          }

                          // ✅ NU A MARCAT ÎNCĂ - afișează butoanele corespunzătoare

                          // PERIOADA DE GRAȚIE (0-5 zile) - nevizitat + fotografie
                          if (loc.in_perioada_gratie) {
                            return (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ 
                                  fontSize: '12px', 
                                  color: '#856404',
                                  textAlign: 'center',
                                  marginBottom: '5px'
                                }}>
                                  📅 Ziua {loc.zile_de_la_finalizare + 1} din 6 pentru marcare
                                </div>
                                
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    onClick={() => marcheazaStatus(loc.id_locatie, 'nevizitat', loc.id_traseu)}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      backgroundColor: '#dc3545',
                                      color: 'white',
                                      border: 'none',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      fontSize: '12px'
                                    }}
                                  >
                                    ❌ Nu mă interesează
                                  </button>
                                </div>

                                {/* Butonul pentru fotografie */}
                                <div>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleUploadFotografie(loc.id_locatie, e)}
                                    style={{ display: 'none' }}
                                    id={`file-upload-${loc.id_locatie}`}
                                    disabled={uploadingFoto}
                                  />
                                  <label
                                    htmlFor={`file-upload-${loc.id_locatie}`}
                                    style={{
                                      display: 'block',
                                      width: '100%',
                                      padding: '8px 12px',
                                      backgroundColor: '#007bff',
                                      color: 'white',
                                      borderRadius: '4px',
                                      cursor: uploadingFoto ? 'not-allowed' : 'pointer',
                                      fontSize: '12px',
                                      textAlign: 'center',
                                      opacity: uploadingFoto ? 0.7 : 1
                                    }}
                                  >
                                    {uploadingFoto ? '📤 Se încarcă...' : '📸 Adaugă fotografie (=vizitat)'}
                                  </label>
                                </div>
                              </div>
                            );
                          }

                          // DUPĂ PERIOADA DE GRAȚIE (5+ zile) - poate marca retroactiv
                          if (loc.dupa_perioada_gratie) {
                            return (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ 
                                  fontSize: '12px', 
                                  color: '#dc3545',
                                  textAlign: 'center',
                                  marginBottom: '5px'
                                }}>
                                  ⚠️ {loc.zile_de_la_finalizare} zile de la finalizare.<br />
                                  Marchează statusul retroactiv:
                                </div>
                                
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    onClick={() => marcheazaStatus(loc.id_locatie, 'nevizitat', loc.id_traseu)}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      backgroundColor: '#dc3545',
                                      color: 'white',
                                      border: 'none',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      fontSize: '12px'
                                    }}
                                  >
                                    ❌ Nu am fost
                                  </button>
                                  <button
                                    onClick={() => marcheazaStatus(loc.id_locatie, 'vizitat', loc.id_traseu)}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      backgroundColor: '#28a745',
                                      color: 'white',
                                      border: 'none',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      fontSize: '12px'
                                    }}
                                  >
                                    ✅ Am fost acolo
                                  </button>
                                </div>
                                
                                {/* Notă explicativă */}
                                <div style={{ 
                                  fontSize: '10px', 
                                  color: '#6c757d',
                                  textAlign: 'center',
                                  fontStyle: 'italic'
                                }}>
                                  💡 Fără fotografie, dar poți marca statusul
                                </div>
                              </div>
                            );
                          }

                          // Fallback pentru alte cazuri
                          return (
                            <div style={{ 
                              padding: '10px', 
                              backgroundColor: '#f8f9fa', 
                              borderRadius: '4px',
                              textAlign: 'center',
                              fontSize: '12px',
                              color: '#6c757d'
                            }}>
                              🤔 Status neclar - contactează suportul<br />
                              <small>Debug: zile={loc.zile_de_la_finalizare}, status={loc.status_vizita}</small>
                            </div>
                          );
                        })() : (
                          // Pentru locațiile adăugate manual (fără traseu)
                          <div style={{ 
                            padding: '10px', 
                            backgroundColor: '#e3f2fd', 
                            borderRadius: '4px',
                            textAlign: 'center',
                            fontSize: '12px',
                            color: '#1976d2'
                          }}>
                            📌 Locație adăugată manual
                          </div>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          ) : (
            <div style={{ 
              height: "350px", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center",
              backgroundColor: "#e9ecef",
              borderRadius: "8px",
              border: "2px dashed #6c757d"
            }}>
              <div style={{ textAlign: "center", color: "#6c757d" }}>
                <p style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>🗺️</p>
                <p>Nu ai trasee salvate încă.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Butonul pentru adăugarea manuală a locațiilor */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        marginBottom: '20px' 
      }}>
        <button
          onClick={deschideModal}
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, #161e44, #264a1c)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 2px 8px rgba(55, 78, 102, 0.3)',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#0056b3';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#007bff';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          ➕ Adaugă locație vizitată manual
        </button>
      </div>

      {/* MODALUL PENTRU ADĂUGAREA LOCAȚIILOR */}
      <ModalAdaugareLocatie />

      {/* Descrierea personalizată cu AI */}
      <div style={{
        backgroundColor: '#f8f9fa',
        padding: '25px',
        borderRadius: '12px',
        border: '1px solid #e9ecef',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 style={{ margin: '0', color: '#333' }}>
            🤖 Profilul tău de călător (AI)
          </h3>
          <button
            onClick={genereazaDescrierePersonalizata}
            disabled={generandDescriere}
            style={{
              padding: '8px 16px',
              backgroundColor: '#161e44',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: generandDescriere ? 'not-allowed' : 'pointer',
              fontSize: '12px',
              opacity: generandDescriere ? 0.7 : 1
            }}
          >
            {generandDescriere ? ' Generez...' : ' Regenerează'}
          </button>
        </div>
        
        <p style={{ 
          margin: '0', 
          color: '#555', 
          fontSize: '16px', 
          lineHeight: '1.6',
          fontStyle: 'italic',
          minHeight: '48px'
        }}>
          {generandDescriere ? 
            '⏳ AI-ul analizează preferințele tale de călătorie...' : 
            (descrierePersonalizata || 'Apasă butonul pentru a genera o descriere personalizată bazată pe locurile tale vizitate.')
          }
        </p>
      </div>

      {/* Recomandările cu Poza Lunii */}
      <div style={{
        backgroundColor: '#f8f9fa',
        padding: '25px',
        borderRadius: '12px',
        border: '1px solid #e9ecef'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: '0', color: '#333' }}>
            💡 Recomandări pentru tine ({recomandari.length})
          </h3>
          
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <select 
              value={algorithmType} 
              onChange={(e) => {
                setAlgorithmType(e.target.value);
                fetchRecomandari(user.email);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #ccc',
                fontSize: '12px'
              }}
            >
              <option value="hybrid">🤖 Hibrid (Recomandat)</option>
              <option value="content">📊 Bazat pe preferințe</option>
              <option value="collaborative">👥 Utilizatori similari</option>
              <option value="geographical">🗺️ Locații apropiate</option>
            </select>
            
            <button
              onClick={() => fetchRecomandari(user.email)}
              style={{
                padding: '6px 12px',
                backgroundColor: '#264a1c',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
               Refresh
            </button>
          </div>
        </div>
        
        {recomandari.length > 0 ? (
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))", 
            gap: "20px" 
          }}>
            {recomandari.slice(0, 6).map((item, index) => {
              console.log('Item complet:', item);
              return(
              <div key={`${item.id_locatie}-${index}`} style={{
                backgroundColor: '#fff',
                border: "1px solid #dee2e6",
                borderRadius: "12px",
                overflow: 'hidden',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                cursor: 'pointer',
                position: 'relative'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
              >

                
                {/* ✅ SECȚIUNEA CU POZA LUNII */}
                {item.poza_lunii ? (
                  <div style={{ position: 'relative', height: '200px', overflow: 'hidden' }}>
                    <img 
                      src={item.poza_lunii.url_fotografie} 
                      alt={`Poza câștigătoare - ${item.nume}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transition: 'transform 0.3s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                      onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    />
                    
                    {/* Overlay cu informații despre poză */}
                    <div style={{
                      position: 'absolute',
                      bottom: '0',
                      left: '0',
                      right: '0',
                      background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                      color: 'white',
                      padding: '15px 12px 8px',
                      fontSize: '11px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span>
                          📸 {item.poza_lunii.fotograf.nume}
                        </span>
                     
                      </div>
                      

                    </div>
                  </div>
                ) : (
                  // Fallback dacă nu există poze
                  <div style={{
                    height: '200px',
                    backgroundColor: '#f1f3f4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#666'
                  }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '48px', marginBottom: '10px' }}>📷</div>
                      <div style={{ fontSize: '12px' }}>Fără poze votate încă</div>
                      <div style={{ fontSize: '10px', color: '#999', marginTop: '5px' }}>
                        Fii primul care votează o poză pentru această locație!
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Informațiile locației */}
                <div style={{ padding: '20px' }}>
                  <h4 style={{ margin: "0 0 10px 0", color: "#007bff", fontSize: '18px' }}>
                    {item.nume}
                  </h4>
                  <p style={{ margin: "5px 0", color: "#666", fontSize: '14px' }}>
                    📍 {item.oras_localitate}, {item.judet}
                  </p>
                  <p style={{ margin: "5px 0", color: "#666", fontSize: '14px' }}>
                    🌍 {item.regiune} • {item.tip}
                  </p>
                  {item.scor && parseFloat(item.scor) > 0 && (
                    <p style={{ margin: "10px 0", color: "#28a745", fontWeight: "bold" }}>
                      ⭐ {parseFloat(item.scor).toFixed(1)}/5
                    </p>
                  )}
                  
                  {/* Motivul recomandării */}
                  {item.recommendation_reason && (
                    <p style={{ 
                      margin: "15px 0 0 0", 
                      color: "#1976d2", 
                      fontSize: '12px',
                      fontStyle: 'italic',
                      borderTop: '1px solid #eee',
                      paddingTop: '12px'
                    }}>
                      💡 {item.recommendation_reason}
                    </p>
                  )}
                  

                  
                  {/* Call to action pentru locațiile fără poze */}
                  {!item.poza_lunii && (
                    <div style={{
                      marginTop: '12px',
                      padding: '8px',
                      backgroundColor: '#fff3cd',
                      borderRadius: '6px',
                      fontSize: '11px',
                      color: '#856404',
                      textAlign: 'center'
                    }}>
                      🎯 <strong>Oportunitate!</strong><br />
                      Locație fără poze votate - poți fi primul care contribuie!
                    </div>
                  )}
                </div>
              </div>
)})}
          </div>
        ) : (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px 20px',
            color: "#6c757d"
          }}>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>🔍</div>
            <p style={{ fontStyle: "italic", margin: '0', fontSize: '16px' }}>
              Nu avem recomandări disponibile momentan.
            </p>
            <p style={{ margin: '10px 0 0 0', fontSize: '14px' }}>
              Explorează mai multe locuri pentru recomandări personalizate!
            </p>
            
            {/* Sugestie pentru început */}
            <div style={{
              marginTop: '20px',
              padding: '15px',
              backgroundColor: '#e3f2fd',
              borderRadius: '8px',
              fontSize: '14px',
              color: '#1976d2'
            }}>
              💡 <strong>Sfat:</strong> Adaugă câteva locații vizitate pentru a primi recomandări personalizate bazate pe preferințele tale!
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
  </div>
);
}
export default Profil;