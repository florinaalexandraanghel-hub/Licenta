import db from "../config/database.js";

// Configurare OpenRouteService
const OPENROUTE_API_KEY = process.env.OPENROUTE_API_KEY; // Adaugă în .env
const OPENROUTE_BASE_URL = 'https://api.openrouteservice.org/v2';

// Prețurile medii de combustibil în România (lei/litru) - actualizează periodic
const PRETURI_COMBUSTIBIL = {
  benzina: 6.8,
  motorina: 6.9,
  gpl: 3.2,
  electric: 0.7, // lei/kWh
  hibrid: 5.5 // estimare medie
};

// Classe pentru Geocoding cu Nominatim
class NominatimGeocoder {
  constructor() {
    this.baseURL = 'https://nominatim.openstreetmap.org';
    this.userAgent = 'TraseeRomania/1.0 (anghelflorina22@stud.ase.ro))'; 
    this.rateLimitMs = 1000;
    this.lastRequestTime = 0;
  }

  async waitForRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.rateLimitMs) {
      await new Promise(resolve => 
        setTimeout(resolve, this.rateLimitMs - timeSinceLastRequest)
      );
    }
    this.lastRequestTime = Date.now();
  }

  async geocodeAddress(address) {
    await this.waitForRateLimit();

    try {
      console.log('🔍 Geocoding:', address);
      const params = new URLSearchParams({
        format: 'json',
        addressdetails: '1',
        limit: '1',
        countrycodes: 'ro',
        q: address
      });

      const url = `${this.baseURL}/search?${params.toString()}`;
      const response = await fetch(url, {
        headers: { 'User-Agent': this.userAgent }
      });

      const data = await response.json();
      
      if (!data || data.length === 0) {
        throw new Error('Adresa nu a fost găsită');
      }

      const result = data[0];
      return {
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
        adresaFormatata: result.display_name,
        source: 'Nominatim'
      };
    } catch (error) {
      console.error('❌ Geocoding error:', error);
      throw error;
    }
  }
}

// Funcție pentru calculul distanței reale între două puncte (formula Haversine)
function calculeazaDistantaHaversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // Raza Pământului în km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distanta = R * c;
  
  return Math.round(distanta * 100) / 100; // Rotunjit la 2 zecimale
}

// Funcție pentru calculul distanței totale pe ruta cu Haversine
function calculeazaDistantaRealaHaversine(coordonatePlecare, destinatiiGeocodate) {
  if (!destinatiiGeocodate || destinatiiGeocodate.length === 0) {
    return { distanta: 0, durata: 0 };
  }

  let distantaTotala = 0;
  let punctulAnterior = coordonatePlecare;
  
  console.log('🧮 Calculez distanțe reale cu Haversine:');
  console.log(`📍 Start: ${punctulAnterior.lat}, ${punctulAnterior.lng}`);
  
  // Calculează distanța la fiecare destinație
  for (let i = 0; i < destinatiiGeocodate.length; i++) {
    const destinatie = destinatiiGeocodate[i];
    const distanta = calculeazaDistantaHaversine(
      punctulAnterior.lat, punctulAnterior.lng,
      destinatie.lat, destinatie.lng
    );
    
    console.log(`📍 ${i + 1}. ${destinatie.denumire_locatie}: ${distanta}km`);
    distantaTotala += distanta;
    punctulAnterior = destinatie; // Pentru următoarea etapă
  }
  
  // Adaugă întoarcerea la punctul de plecare
  const distantaIntoarcere = calculeazaDistantaHaversine(
    punctulAnterior.lat, punctulAnterior.lng,
    coordonatePlecare.lat, coordonatePlecare.lng
  );
  
  console.log(`🔄 Întoarcere la start: ${distantaIntoarcere}km`);
  distantaTotala += distantaIntoarcere;
  
  // Estimează durata (60 km/h viteza medie)
  const durataEstimata = distantaTotala / 60;
  
  console.log(`📊 Total Haversine: ${distantaTotala}km în ${durataEstimata.toFixed(2)}h`);
  
  return {
    distanta: Math.round(distantaTotala * 100) / 100,
    durata: Math.round(durataEstimata * 100) / 100
  };
}

// Classe pentru calculul rutelor cu OpenRouteService (cu fallback îmbunătățit)
class OpenRouteCalculator {
  constructor() {
    this.apiKey = OPENROUTE_API_KEY;
    this.baseURL = OPENROUTE_BASE_URL;
    this.rateLimitMs = 2000; // 2 secunde între requests
    this.lastRequestTime = 0;
  }

  async waitForRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.rateLimitMs) {
      await new Promise(resolve => 
        setTimeout(resolve, this.rateLimitMs - timeSinceLastRequest)
      );
    }
    this.lastRequestTime = Date.now();
  }

  async calculateOptimizedRoute(startCoords, destinations) {
    await this.waitForRateLimit();

    try {
      console.log('🗺️ Calculez ruta optimizată cu OpenRouteService...');
      
      if (!destinations || destinations.length === 0) {
        return {
          totalDistanceKm: 0,
          totalDurationHours: 0,
          optimizedOrder: [],
          error: 'Nu există destinații'
        };
      }

      // Construiește coordonatele pentru API
      const coordinates = [
        [startCoords.lng, startCoords.lat], // Start
        ...destinations.map(dest => [dest.lng, dest.lat]), // Destinații
        [startCoords.lng, startCoords.lat] // Întoarcere la start
      ];

      const body = {
        coordinates: coordinates,
        format: 'json',
        instructions: false,
        geometry: false
      };

      const url = `${this.baseURL}/directions/driving-car`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error(`OpenRouteService error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        return {
          totalDistanceKm: Math.round(route.summary.distance / 1000 * 100) / 100,
          totalDurationHours: Math.round(route.summary.duration / 3600 * 100) / 100,
          optimizedOrder: destinations.map((_, index) => index), // Ordinea originală
          source: 'OpenRouteService'
        };
      }
      
      throw new Error('Nu s-a găsit ruta');
    } catch (error) {
      console.error('❌ OpenRouteService error:', error);
      
      // ✅ FALLBACK ÎMBUNĂTĂȚIT - folosește Haversine în loc de estimare fixă
      console.log('🔄 Fallback la calculul Haversine...');
      const haversineResult = calculeazaDistantaRealaHaversine(startCoords, destinations);
      
      return {
        totalDistanceKm: haversineResult.distanta,
        totalDurationHours: haversineResult.durata,
        optimizedOrder: destinations ? destinations.map((_, index) => index) : [],
        source: 'Haversine (OpenRouteService indisponibil)',
        fallback: true
      };
    }
  }
}

// Funcție îmbunătățită pentru calculul costului combustibilului
const calculeazaCostCombustibilReal = async (adresaPlecare, obiective, tipCombustibil) => {
  try {
    console.log('⛽ Calculez costul combustibilului real...');
    
    // Verifică tipul combustibilului
    if (!tipCombustibil || typeof tipCombustibil !== 'string') {
      console.warn("Tip combustibil invalid, folosesc benzina ca default");
      tipCombustibil = 'benzina';
    }

    if (!obiective || !Array.isArray(obiective) || obiective.length === 0) {
      console.log('⚠️ Nu există obiective pentru calculul rutei');
      return {
        distantaTotal: 0,
        combustibilNecesar: 0,
        pretPeLitru: PRETURI_COMBUSTIBIL[tipCombustibil] || PRETURI_COMBUSTIBIL.benzina,
        costCombustibil: 0,
        detalii: "Nu există destinații",
        source: 'Calcul local'
      };
    }

    // 1. Geocodează adresa de plecare
    const geocoder = new NominatimGeocoder();
    const coordonatePlecare = await geocoder.geocodeAddress(adresaPlecare);
    
    // 2. Geocodează destinațiile (obiectivele)
    const destinatiiGeocodate = [];
    for (const obiectiv of obiective) {
      try {
        // Construiește adresa obiectivului
        const adresaObiectiv = `${obiectiv.denumire_locatie}, ${obiectiv.oras_localitate}, ${obiectiv.judet}`;
        const coordonate = await geocoder.geocodeAddress(adresaObiectiv);
        
        destinatiiGeocodate.push({
          ...obiectiv,
          lat: coordonate.lat,
          lng: coordonate.lng,
          adresaGeocodata: coordonate.adresaFormatata
        });
        
        console.log(`✅ Geocodat: ${obiectiv.denumire_locatie} → ${coordonate.lat}, ${coordonate.lng}`);
      } catch (error) {
        console.error(`❌ Nu s-a putut geocoda: ${obiectiv.denumire_locatie}`, error.message);
        // Adaugă coordonate aproximative pentru România dacă geocoding-ul eșuează
        destinatiiGeocodate.push({
          ...obiectiv,
          lat: 45.9432,
          lng: 24.9668,
          adresaGeocodata: `${obiectiv.oras_localitate}, ${obiectiv.judet} (aproximativ)`
        });
      }
    }

    // 3. Calculează ruta optimizată cu OpenRouteService (cu fallback Haversine)
    const routeCalculator = new OpenRouteCalculator();
    const routeResult = await routeCalculator.calculateOptimizedRoute(
      coordonatePlecare, 
      destinatiiGeocodate
    );

    // 4. Calculează costul combustibilului
    const distantaTotala = routeResult.totalDistanceKm;
    const consumMediu = tipCombustibil === 'electric' ? 15 : 8; // litri/100km sau kWh/100km
    const combustibilNecesar = (distantaTotala / 100) * consumMediu;
    const pretCombustibil = PRETURI_COMBUSTIBIL[tipCombustibil] || PRETURI_COMBUSTIBIL.benzina;
    const costTotal = combustibilNecesar * pretCombustibil;

    const rezultat = {
      distantaTotal: distantaTotala,
      durataTotal: routeResult.totalDurationHours,
      combustibilNecesar: Math.round(combustibilNecesar * 10) / 10,
      pretPeLitru: pretCombustibil,
      costCombustibil: Math.round(costTotal),
      detalii: `${distantaTotala}km în ${routeResult.totalDurationHours}h, ${combustibilNecesar.toFixed(1)}${tipCombustibil === 'electric' ? 'kWh' : 'L'}`,
      coordonatePlecare,
      destinatiiGeocodate,
      routeInfo: routeResult,
      source: routeResult.source
    };

    console.log('✅ Cost combustibil calculat:', rezultat);
    return rezultat;
    
  } catch (error) {
    console.error("❌ Eroare la calculul costului combustibilului:", error);
    
    // ✅ FALLBACK ÎMBUNĂTĂȚIT - folosește Haversine dacă ai coordonatele
    if (error.coordonatePlecare && error.destinatiiGeocodate) {
      console.log('🔄 Fallback la calculul Haversine pentru cost...');
      const haversineResult = calculeazaDistantaRealaHaversine(
        error.coordonatePlecare, 
        error.destinatiiGeocodate
      );
      
      const distantaTotala = haversineResult.distanta;
      const consumMediu = tipCombustibil === 'electric' ? 15 : 8;
      const combustibilNecesar = (distantaTotala / 100) * consumMediu;
      const pretCombustibil = PRETURI_COMBUSTIBIL[tipCombustibil] || PRETURI_COMBUSTIBIL.benzina;
      const costTotal = combustibilNecesar * pretCombustibil;
      
      return {
        distantaTotal: distantaTotala,
        durataTotal: haversineResult.durata,
        combustibilNecesar: Math.round(combustibilNecesar * 10) / 10,
        pretPeLitru: pretCombustibil,
        costCombustibil: Math.round(costTotal),
        detalii: `${distantaTotala}km în ${haversineResult.durata}h, ${combustibilNecesar.toFixed(1)}${tipCombustibil === 'electric' ? 'kWh' : 'L'}`,
        source: 'Haversine (fallback complet)',
        fallback: true
      };
    }
    
    // Fallback complet dacă nu ai coordonate
    const numarObiective = Array.isArray(obiective) ? obiective.length : 0;
    const distantaEstimata = numarObiective * 80; // Redus de la 100 la 80km
    const consumMediu = tipCombustibil === 'electric' ? 15 : 8;
    const combustibilNecesar = (distantaEstimata / 100) * consumMediu;
    const pretCombustibil = PRETURI_COMBUSTIBIL[tipCombustibil] || PRETURI_COMBUSTIBIL.benzina;
    const costTotal = combustibilNecesar * pretCombustibil;
    
    return {
      distantaTotal: distantaEstimata,
      combustibilNecesar: Math.round(combustibilNecesar * 10) / 10,
      pretPeLitru: pretCombustibil,
      costCombustibil: Math.round(costTotal),
      detalii: `${distantaEstimata}km (estimat), ${combustibilNecesar.toFixed(1)}${tipCombustibil === 'electric' ? 'kWh' : 'L'}`,
      source: 'Estimare (toate serviciile indisponibile)',
      fallback: true
    };
  }
};

// FUNCȚIA care face geocoding real
const geocodeAdresaReal = async (adresa) => {
  try {
    console.log('🔍 Geocoding real pentru:', adresa);
    
    // Rate limiting pentru Nominatim
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const params = new URLSearchParams({
      format: 'json',
      addressdetails: '1',
      limit: '1',
      countrycodes: 'ro',
      q: adresa
    });

    const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
    const response = await fetch(url, {
      headers: { 
        'User-Agent': 'TraseeRomania/1.0 (anghelflorina22@stud.ase.ro)'
      }
    });

    const data = await response.json();
    
    if (data && data.length > 0) {
      const result = data[0];
      console.log(`✅ Geocoding reușit: ${adresa} → ${result.lat}, ${result.lon}`);
      
      return {
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
        adresaFormatata: result.display_name,
        source: 'Nominatim'
      };
    }
    
    throw new Error('Adresa nu a fost găsită');
  } catch (error) {
    console.error("❌ Eroare la geocoding:", error);
    
    // IMPORTANT: Trebuie să returneze lat și lng pentru fallback!
    return {
      lat: 44.4268,  // ← TREBUIE să existe pentru fallback
      lng: 26.1025,  // ← TREBUIE să existe pentru fallback
      adresaFormatata: adresa + " (aproximativ - geocoding eșuat)",
      source: 'Fallback'
    };
  }
};
// Generare traseu - ACTUALIZAT
export const genereazaTraseu = async (req, res) => {
  try {
    console.log("🚀 Generare traseu - cerere primită:", req.body);

    const {
      Regiune,
      Buget,
      Numar_de_persoane,
      Pet_Friendly,
      Kid_Friendly,
      Accesibilitate,
      Tipuri,
      PerioadaInceput,
      PerioadaSfarsit,
      Numar_obiective,
      AdresaPlecare,
      TipCombustibil,
    } = req.body;

    const email = req.userEmail;

    if (!Regiune || !PerioadaInceput || !PerioadaSfarsit || !AdresaPlecare || !Buget) {
      return res.status(400).json({
        message: "Toate câmpurile obligatorii trebuie completate.",
        campuriLipsa: {
          Regiune: !Regiune,
          PerioadaInceput: !PerioadaInceput,
          PerioadaSfarsit: !PerioadaSfarsit,
          AdresaPlecare: !AdresaPlecare,
          Buget: !Buget
        }
      });
    }

    if (!email) {
      return res.status(401).json({ message: "Utilizator neautentificat" });
    }

    const startDate = new Date(PerioadaInceput);
    const endDate = new Date(PerioadaSfarsit);
    const Numar_de_zile = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

    const utilizator = await new Promise((resolve, reject) => {
      db.query("SELECT id_utilizator FROM utilizatori WHERE email = ?", [email], (err, results) => {
        if (err || results.length === 0) return reject(err || new Error("Utilizator nu există"));
        resolve(results[0]);
      });
    });

    const idUtilizator = utilizator.id_utilizator;

    const locatiiVizitate = await new Promise((resolve, reject) => {
      db.query("SELECT id_locatie FROM locatii_vizitate WHERE id_utilizator = ?", [idUtilizator], (err, results) => {
        if (err) return reject(err);
        const idsVizitate = results.map(row => Number(row.id_locatie));
        resolve(idsVizitate);
      });
    });

    const filters = ["l.regiune = ?"];
    const params = [Regiune];

    if (Pet_Friendly === "da") filters.push("l.pet_friendly = 'da'");
    if (Kid_Friendly === "da") filters.push("l.kid_friendly = 'da'");
    if (Accesibilitate === "da") filters.push("l.accesibility = 'da'");

    if (Tipuri && Array.isArray(Tipuri) && Tipuri.length > 0) {
      const tipuriPlaceholders = Tipuri.map(() => "?").join(",");
      filters.push(`l.tip IN (${tipuriPlaceholders})`);
      params.push(...Tipuri);
    }

    if (locatiiVizitate.length > 0) {
      const placeholders = locatiiVizitate.map(() => "?").join(",");
      filters.push(`l.id_locatie NOT IN (${placeholders})`);
      params.push(...locatiiVizitate);
    }

    const obiectiveQuery = `
      SELECT l.* FROM locatii l
      WHERE ${filters.join(" AND ")}
      ORDER BY l.scor DESC
      LIMIT ?
    `;
    params.push(Number(Numar_obiective) || 5);

    const obiective = await new Promise((resolve, reject) => {
      db.query(obiectiveQuery, params, (err, results) => {
        if (err) return reject(err);
        resolve(results.map(row => ({ ...row, id_locatie: Number(row.id_locatie) })));
      });
    });

    if (obiective.length === 0) {
      return res.status(400).json({
        message: "Nu s-au găsit obiective nevizitate în această regiune cu criteriile specificate.",
        sugestie: "Încearcă o altă regiune sau modifică criteriile de căutare."
      });
    }

    const costCombustibil = await calculeazaCostCombustibilReal(AdresaPlecare, obiective, TipCombustibil);
    const bugetNumeric = Number(Buget);
    const bugetRamas = bugetNumeric - costCombustibil.costCombustibil;

    if (bugetRamas <= 0) {
      return res.status(400).json({
        message: `Bugetul nu acoperă costul combustibilului (${costCombustibil.costCombustibil} lei).`,
        costCombustibil: costCombustibil.costCombustibil,
        bugetTotal: bugetNumeric,
        detaliiRuta: costCombustibil.detalii
      });
    }

    const numarPersoane = Number(Numar_de_persoane) || 1;
    const obiectiveFiltrate = obiective.filter(obj => {
      const pretTotal = (Number(obj.pret_intrare) || 0) * numarPersoane;
      return pretTotal <= bugetRamas && !locatiiVizitate.includes(obj.id_locatie);
    });

    const coordonatePlecare = await geocodeAdresaReal(AdresaPlecare);

    const evenimente = await new Promise((resolve) => {
      const pretMaxEveniment = bugetRamas / 2;
      const evenimenteQuery = `
        SELECT ed.data_incepere, ed.data_finalizare, ed.program, ed.pret_eveniment, e.denumire_eveniment
        FROM evenimente_detalii ed
        JOIN evenimente e ON e.id_eveniment = ed.id_eveniment
        JOIN locatii l ON l.id_locatie = ed.id_locatie
        WHERE l.regiune = ?
          AND ed.data_incepere <= ?
          AND ed.data_finalizare >= ?
          AND (ed.pret_eveniment IS NULL OR ed.pret_eveniment <= ?)
      `;
      db.query(evenimenteQuery, [Regiune, PerioadaSfarsit, PerioadaInceput, pretMaxEveniment], (err, results) => {
        resolve(err ? [] : results);
      });
    });

    const costObiective = obiectiveFiltrate.reduce((total, obj) => {
      return total + (Number(obj.pret_intrare) || 0) * numarPersoane;
    }, 0);

    const costEvenimente = evenimente.reduce((total, ev) => {
      return total + (Number(ev.pret_eveniment) || 0) * numarPersoane;
    }, 0);

    const costTotal = costCombustibil.costCombustibil + costObiective + costEvenimente;
    const bugetRamasTotal = bugetNumeric - costTotal;

    // Verificare finală suprapunere accidentală
    const obiectiveFinaleIds = new Set(obiectiveFiltrate.map(obj => Number(obj.id_locatie)));
    const overlapFinal = locatiiVizitate.filter(id => obiectiveFinaleIds.has(id));
    if (overlapFinal.length > 0) {
      console.warn("❗ Suprapunere identificată în rezultatul final:", overlapFinal);
    }

    const obiectiveFinale = obiectiveFiltrate.map(obj => ({
      ...obj,
      esteNou: !locatiiVizitate.includes(obj.id_locatie)
    }));

    const raspuns = {
      message: "Traseu generat cu succes!",
      traseu: {
        destinatie: Regiune,
        buget: {
          total: bugetNumeric,
          combustibil: costCombustibil.costCombustibil,
          obiective: costObiective,
          evenimente: costEvenimente,
          ramas: bugetRamasTotal,
          detaliiCombustibil: costCombustibil.detalii,
          detaliiRuta: {
            distantaTotala: costCombustibil.distantaTotal,
            durataTotala: costCombustibil.durataTotal,
            sursa: costCombustibil.source
          }
        },
        durata: `${Numar_de_zile} zile`,
        persoane: numarPersoane,
        adresaPlecare: AdresaPlecare,
        coordonatePlecare: coordonatePlecare,
        tipCombustibil: TipCombustibil || 'benzina',
        tipuriSelectate: Tipuri || [],
        obiective: costCombustibil.destinatiiGeocodate || obiectiveFinale,
        evenimente,
        costCombustibil: costCombustibil,
        rutaOptimizata: costCombustibil.routeInfo,
        debug: {
          utilizatorId: idUtilizator,
          locatiiVizitate: locatiiVizitate.length,
          obiectiveGasite: obiective.length,
          obiectiveFiltrate: obiectiveFiltrate.length
        }
      },
    };

    console.log("✅ Traseu generat cu succes!");
    res.status(200).json(raspuns);

  } catch (error) {
    console.error("❌ Eroare critică la generarea traseului:", error);
    res.status(500).json({
      message: "Eroare internă la generarea traseului.",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Salvare traseu 

export const salveazaTraseu = (req, res) => {
  const { traseu } = req.body;
  const userId = req.userId;

  // DEBUG COMPLET - Afișează TOATE datele primite
  console.log("🔍 DEBUG COMPLET - req.body:", JSON.stringify(req.body, null, 2));
  console.log("🔍 DEBUG - traseu object:", JSON.stringify(traseu, null, 2));
  console.log("🔍 DEBUG - traseu.buget:", traseu?.buget);
  console.log("🔍 DEBUG - traseu.buget.total:", traseu?.buget?.total);
  console.log("🔍 DEBUG - traseu.persoane:", traseu?.persoane);
  console.log("🔍 DEBUG - userId:", userId);

  if (!traseu || !userId) {
    console.log("❌ EROARE: Date insuficiente");
    return res.status(400).json({ message: "Date insuficiente" });
  }

  if (!traseu.obiective || !Array.isArray(traseu.obiective)) {
    console.log("❌ EROARE: Obiective lipsesc sau sunt invalide");
    return res.status(400).json({ message: "Obiectivele traseului lipsesc sau sunt invalide" });
  }

  // MAPAREA DATELOR CU VERIFICĂRI DETALIATE
  const dataFinalizareCalatorie = traseu.PerioadaSfarsit;
  
  // DEBUGGING pentru buget
  console.log("🔍 BUGET DEBUG:");
  console.log("  - traseu.buget:", traseu.buget);
  console.log("  - typeof traseu.buget:", typeof traseu.buget);
  console.log("  - traseu.buget?.total:", traseu.buget?.total);
  console.log("  - typeof traseu.buget?.total:", typeof traseu.buget?.total);
  
  let bugetTotal = 0;
  if (traseu.buget && traseu.buget.total !== undefined && traseu.buget.total !== null) {
    bugetTotal = parseFloat(traseu.buget.total);
    console.log("  - bugetTotal procesat:", bugetTotal);
  } else {
    console.log("  - ❌ BUGET LIPSEȘTE SAU ESTE NULL/UNDEFINED");
  }

  // DEBUGGING pentru persoane
  console.log("🔍 PERSOANE DEBUG:");
  console.log("  - traseu.persoane:", traseu.persoane);
  console.log("  - typeof traseu.persoane:", typeof traseu.persoane);
  
  let numarPersoane = 1;
  if (traseu.persoane !== undefined && traseu.persoane !== null) {
    numarPersoane = parseInt(traseu.persoane);
    console.log("  - numarPersoane procesat:", numarPersoane);
  } else {
    console.log("  - ❌ PERSOANE LIPSEȘTE SAU ESTE NULL/UNDEFINED");
  }

  console.log("📊 VALORI FINALE PENTRU DB:");
  console.log("  - dataFinalizareCalatorie:", dataFinalizareCalatorie);
  console.log("  - bugetTotal:", bugetTotal, "(tip:", typeof bugetTotal, ")");
  console.log("  - numarPersoane:", numarPersoane, "(tip:", typeof numarPersoane, ")");

  if (!dataFinalizareCalatorie) {
    console.log("❌ EROARE: Data finalizării călătoriei lipsește");
    return res.status(400).json({ message: "Data finalizării călătoriei este obligatorie" });
  }

  // SALVEAZĂ TRASEUL ÎN TABELA `trasee`
  const queryTraseu = `INSERT INTO trasee () VALUES ()`;

  db.query(queryTraseu, (err, result) => {
    if (err) {
      console.log("❌ EROARE la inserarea traseului:", err.message);
      return res.status(500).json({ message: "Eroare la salvarea traseului: " + err.message });
    }

    console.log("✅ Traseu salvat cu ID:", result.insertId);
    const idTraseu = result.insertId;

    const obiective = traseu.obiective;
    const insertPromises = obiective.map((obj, index) => {
      return new Promise((resolve, reject) => {
        if (!obj.id_locatie) {
          console.log(`❌ Obiectivul ${index} nu are id_locatie:`, obj);
          reject(new Error(`Obiectivul ${index} nu are id_locatie`));
          return;
        }

        // CONVERSII EXPLICITE CU DEBUGGING
        const bugetDB = parseFloat(bugetTotal) || 0;
        const persoaneDB = parseInt(numarPersoane) || 1;
        const idLocatieDB = parseInt(obj.id_locatie);

        console.log(`🔍 OBIECTIV ${index} - Parametrii pentru DB:`, {
          idTraseu: idTraseu,
          idLocatieDB: idLocatieDB,
          userId: userId,
          dataFinalizareCalatorie: dataFinalizareCalatorie,
          bugetDB: bugetDB,
          persoaneDB: persoaneDB
        });

        // INSEREAZĂ ÎN trasee_locatii CU TOATE DATELE
        const query = `
          INSERT INTO trasee_locatii (
            id_traseu, 
            id_locatie, 
            id_utilizator, 
            data_vizita, 
            buget, 
            numar_persoane, 
            include_copii, 
            include_animale, 
            include_dizabilitati
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
          idTraseu, 
          idLocatieDB, 
          userId, 
          dataFinalizareCalatorie,
          bugetDB,        // TREBUIE să fie !== 0 dacă bugetTotal > 0
          persoaneDB,     // TREBUIE să fie !== 1 dacă numarPersoane > 1
          0,              // include_copii
          0,              // include_animale
          0               // include_dizabilitati
        ];

        console.log(`🔍 SQL QUERY:`, query);
        console.log(`🔍 SQL PARAMS:`, params);

        db.query(query, params, (e, insertResult) => {
          if (e) {
            console.log(`❌ Eroare SQL la obiectivul ${index}:`, e.message);
            console.log(`❌ SQL Error Code:`, e.code);
            console.log(`❌ SQL State:`, e.sqlState);
            console.log(`❌ Parametrii care au cauzat eroarea:`, params);
            reject(e);
          } else {
            console.log(`✅ Obiectiv ${index} salvat cu succes`);
            console.log(`✅ Insert result:`, insertResult);
            resolve();
          }
        });
      });
    });

    Promise.all(insertPromises)
      .then(() => {
        console.log("🎉 Toate obiectivele au fost salvate cu succes!");
        
        // VERIFICĂ REZULTATUL FINAL CU DEBUGGING
        const verificareQuery = `
          SELECT 
            tl.id_traseu, 
            tl.id_locatie, 
            tl.buget, 
            tl.numar_persoane, 
            tl.data_vizita,
            l.denumire_locatie
          FROM trasee_locatii tl
          LEFT JOIN locatii l ON l.id_locatie = tl.id_locatie
          WHERE tl.id_traseu = ?
          ORDER BY tl.id_locatie
        `;
        
        db.query(verificareQuery, [idTraseu], (errVerif, resultsVerif) => {
          if (errVerif) {
            console.log("❌ Eroare la verificarea datelor salvate:", errVerif.message);
          } else {
            console.log("📊 VERIFICARE FINALĂ - Date salvate în trasee_locatii:");
            resultsVerif.forEach((row, idx) => {
              console.log(`  ${idx + 1}. ${row.denumire_locatie}:`);
              console.log(`     - Buget: ${row.buget} (tip: ${typeof row.buget})`);
              console.log(`     - Persoane: ${row.numar_persoane} (tip: ${typeof row.numar_persoane})`);
              console.log(`     - Data: ${row.data_vizita}`);
            });
            
            // VERIFICĂ DACĂ SUNT NULL
            const budgetNull = resultsVerif.filter(r => r.buget === null);
            const persoaneNull = resultsVerif.filter(r => r.numar_persoane === null);
            
            if (budgetNull.length > 0) {
              console.log("❌ PROBLEME CU BUGET: Următoarele rânduri au buget NULL:", budgetNull.length);
            }
            if (persoaneNull.length > 0) {
              console.log("❌ PROBLEME CU PERSOANE: Următoarele rânduri au persoane NULL:", persoaneNull.length);
            }
          }
        });
        
        res.status(200).json({ 
          message: "Traseu salvat cu succes!",
          idTraseu: idTraseu,
          numarObiective: obiective.length,
          bugetTrimis: bugetTotal,
          persoaneTrimise: numarPersoane,
          debug: "Vezi consola pentru detalii complete"
        });
      })
      .catch((e) => {
        console.log("❌ Eroare la salvarea unuia sau mai multor obiective:", e.message);
        res.status(500).json({ 
          message: "Eroare la salvarea obiectivelor traseului.",
          error: e.message 
        });
      });
  });
};