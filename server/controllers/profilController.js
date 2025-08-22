// profilController.js - VERSIUNEA CORECTATĂ PENTRU ES MODULES

import db from "../config/database.js";

// ===== IMPORTURI PENTRU AI =====
import fetch from 'node-fetch';
import jwt from 'jsonwebtoken'; // ✅ ADĂUGAT - lipsea

import { getFotografieLuna } from "../controllers/votareController.js"

// ===== FUNCȚII HELPER PENTRU AI =====

// Funcție pentru categorizarea tipurilor
const categorizeTip = (tipOriginal) => {
  if (!tipOriginal) return 'cultural';
  
  const tipLower = tipOriginal.toLowerCase();
  
  if (tipLower.includes('muzeu') || tipLower.includes('castel') || 
      tipLower.includes('istoric') || tipLower.includes('patrimoniu') ||
      tipLower.includes('memorial') || tipLower.includes('monument')) {
    return 'cultural';
  }
  if (tipLower.includes('munte') || tipLower.includes('hiking') || 
      tipLower.includes('vârf') || tipLower.includes('escaladă') ||
      tipLower.includes('drumeție') || tipLower.includes('cabană')) {
    return 'aventuros';
  }
  if (tipLower.includes('parc') || tipLower.includes('natural') || 
      tipLower.includes('rezervație') || tipLower.includes('delta') ||
      tipLower.includes('lac') || tipLower.includes('pădure')) {
    return 'natural';
  }
  if (tipLower.includes('oraș') || tipLower.includes('urban') || 
      tipLower.includes('centru') || tipLower.includes('mall') ||
      tipLower.includes('piață') || tipLower.includes('boulevard')) {
    return 'urban';
  }
  if (tipLower.includes('mănăstire') || tipLower.includes('biserică') || 
      tipLower.includes('catedrală') || tipLower.includes('spiritual')) {
    return 'religios';
  }
  return 'cultural'; // default
};

// Funcție pentru detectarea contrastelor
const areContrasting = (tip1, tip2) => {
  const contrasts = {
    'cultural': ['aventuros', 'natural'],
    'urban': ['natural', 'aventuros'],
    'aventuros': ['cultural', 'urban'],
    'religios': ['aventuros', 'urban'],
    'natural': ['urban', 'cultural']
  };
  
  return contrasts[tip1]?.includes(tip2) || false;
};

// Funcție pentru analizarea personalității
const analyzePersonality = (locuriVizitate) => {
  const scores = {
    cultural: 0,
    aventuros: 0,
    natural: 0,
    urban: 0,
    religios: 0
  };
  
  const details = {
    locatiiPeTip: {},
    contraste: [],
    regiuni: new Set(),
    totalVisits: locuriVizitate.length
  };
  
  // Categorizează fiecare vizită
  locuriVizitate.forEach(loc => {
    const tip = categorizeTip(loc.tip);
    scores[tip]++;
    
    if (!details.locatiiPeTip[tip]) details.locatiiPeTip[tip] = [];
    details.locatiiPeTip[tip].push(loc.nume);
    
    if (loc.regiune) {
      details.regiuni.add(loc.regiune);
    }
  });
  
  // Găsește tipul dominant și secundar
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [dominant, dominantCount] = sorted[0];
  const [secondary, secondaryCount] = sorted[1];
  
  // Detectează contrastele
  if (secondaryCount > 0 && secondaryCount / dominantCount > 0.2 && areContrasting(dominant, secondary)) {
    details.contraste.push({
      principal: dominant,
      secundar: secondary,
      ratio: secondaryCount / dominantCount
    });
  }
  
  return { scores, details, dominant, secondary };
};

// Funcție pentru construirea prompt-ului în română
const buildRomanianPrompt = (analysis) => {
  const { scores, details, dominant, secondary } = analysis;
  
  const tipuriRomana = {
    cultural: 'istorie și cultură',
    aventuros: 'aventuri montane și drumeții',
    natural: 'natură și parcuri',
    urban: 'explorarea orașelor',
    religios: 'obiective religioase și spirituale'
  };
  
  let prompt = `Profil călător: `;
  
  // Tipul principal
  prompt += `Pasionat în principal de ${tipuriRomana[dominant]} cu ${scores[dominant]} vizite. `;
  
  // Contrastele - partea specială!
  if (details.contraste.length > 0) {
    const contrast = details.contraste[0];
    prompt += `Surprinzător, s-a aventurat și în ${tipuriRomana[contrast.secundar]} de ${scores[contrast.secundar]} ori, arătând o latură neașteptată. `;
  }
  
  // Experiența
  if (details.totalVisits > 10) {
    prompt += `Călător experimentat cu ${details.totalVisits} destinații. `;
  } else if (details.totalVisits > 5) {
    prompt += `Călător în dezvoltare cu ${details.totalVisits} locuri explorate. `;
  } else {
    prompt += `Călător începător cu ${details.totalVisits} experiențe. `;
  }
  
  // Regiunea
  prompt += `Explorat ${details.regiuni.size} regiuni din România. `;
  
  prompt += `Scrie o descriere personalizată în română (8-10 propoziții), cu un ton puțin formal, dar prietenos și accesibil.`;
  
  return prompt;
};

// ✅ FUNCȚIA generateWithHuggingFace CORECTATĂ PENTRU ES MODULES
const generateWithHuggingFace = async (prompt, analysis) => {
  const { dominant, scores, details } = analysis;
  const tipuriRomana = {
    cultural: 'istorie și cultură',
    aventuros: 'aventuri montane și drumeții',
    natural: 'natură și parcuri',
    urban: 'explorarea orașelor',
    religios: 'obiective religioase și spirituale'
  };
  
  const dominantTip = tipuriRomana[dominant];
  
  // Construiește un text mai complet, dinamic
  const descrieri = [
    `Ești un călător pasionat mai ales de ${dominantTip}, având în total ${details.totalVisits} vizite. Ai explorat ${details.regiuni.size} regiuni din România, iar fiecare experiență îți îmbogățește perspectiva culturală.`,
    `Profilul tău de călător se evidențiază prin interesul pentru ${dominantTip} și o experiență de ${details.totalVisits} vizite. Ai vizitat ${details.regiuni.size} regiuni diverse, acumulând amintiri valoroase.`,
    `Cu ${details.totalVisits} vizite în special în domeniul ${dominantTip}, ai dezvoltat un profil complex de explorator. Descoperirile tale în ${details.regiuni.size} regiuni românești reflectă pasiunea ta pentru diversitate culturală.`
  ];
  
  // Selectează aleatoriu
  return descrieri[Math.floor(Math.random() * descrieri.length)];
};


// ✅ FUNCȚIA generateFallbackDescription PENTRU ES MODULES
const generateFallbackDescription = (prompt) => {
  const templates = [
    "Ești un călător pasionat cu o bogată experiență în explorarea României. Fiecare destinație vizitată îți adaugă noi perspective și amintiri de neprețuit.",
    
    "Cu fiecare călătorie descoperi noi față ale frumuseții României, de la monumente istorice la peisaje spectaculoase, construindu-ți o colecție impresionantă de experiențe.",
    
    "Pasiunea ta pentru călătorii te-a purtat prin diverse colțuri ale țării, iar fiecare destinație explorată îți îmbogățește cunoștințele și îți deschide noi orizonturi.",
    
    "Călătoriile tale reflectă o dorință constantă de a descoperi și de a înțelege diversitatea culturală și istorică a României. Fiecare experiență contribuie la profilul tău de călător experimentat.",
    
    "Prin aventurile tale de călătorie, ai reușit să construiești o hartă personală a României, plină de amintiri prețioase și descoperiri fascinante."
  ];

  // Selectează random un template
  const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
  
  console.log('🔄 Folosesc descriere fallback generată random (ES modules)');
  return randomTemplate;
};

// ✅ FUNCȚIA generateWithRomanianModel PENTRU ES MODULES
const generateWithRomanianModel = async (prompt) => {
  try {
    // Încearcă cu un model care ar putea avea suport pentru română
    const response = await fetch('https://api-inference.huggingface.co/models/readerbench/RoBERT-base', {
      headers: {
        'Authorization': `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
      body: JSON.stringify({
        inputs: prompt,
        options: {
          wait_for_model: true
        }
      })
    });

    if (response.ok) {
      const result = await response.json();
      console.log('🇷🇴 Model românesc result:', result);
      return result[0]?.generated_text || null;
    }
  } catch (error) {
    console.log('🇷🇴 Model românesc nu funcționează:', error.message);
  }
  
  return null;
};

// ✅ FUNCȚIA PRINCIPALĂ generateDescription PENTRU ES MODULES
const generateDescription = async (prompt) => {
  try {
    console.log('🚀 Generare descriere AI pentru:', prompt);

    // Încearcă mai întâi cu model românesc
    const romanianResult = await generateWithRomanianModel(prompt);
    if (romanianResult) {
      return romanianResult;
    }

    // Apoi cu modelele standard
    return await generateWithHuggingFace(prompt);
    
  } catch (error) {
    console.error('❌ AI indisponibil, folosesc fallback:', error.message);
    
    // ✅ FALLBACK ÎMBUNĂTĂȚIT BAZAT PE PROMPT
    return generateFallbackDescription(prompt);
  }
};

// ✅ EXPORT ES MODULE în loc de module.exports
export { generateDescription };

// ===== HELPER PENTRU FOTOGRAFIA SĂPTĂMÂNII =====
const getFotografieSaptamana = async (idLocatie) => {
  return new Promise((resolve) => {
    // Încearcă să găsească câștigătoarea săptămânii curente
    const currentWeekQuery = `
      SELECT 
        f.id_fotografie,
        f.url_fotografie,
        u.nume_utilizator as fotograf,
        COUNT(v.id_vot) as voturi_saptamana,
        COUNT(c.id_comparatie) as comparatii_saptamana,
        'castigatoare_saptamana' as tip
      FROM fotografii f
      LEFT JOIN utilizatori u ON f.id_utilizator = u.id_utilizator
      LEFT JOIN voturi_fotografii v ON f.id_fotografie = v.id_fotografie 
        AND YEARWEEK(v.data_vot) = YEARWEEK(NOW())
      LEFT JOIN comparatii_fotografii c ON f.id_fotografie = c.id_fotografie_castigatoare
        AND YEARWEEK(c.data_comparatie) = YEARWEEK(NOW())
      WHERE f.id_locatie = ?
        AND YEARWEEK(f.data_upload) = YEARWEEK(NOW())
      GROUP BY f.id_fotografie
      ORDER BY voturi_saptamana DESC, comparatii_saptamana DESC
      LIMIT 1
    `;

    db.query(currentWeekQuery, [idLocatie], (err, results) => {
      if (err || !results || results.length === 0) {
        // Fallback la cea mai votată din toate timpurile
        const allTimeQuery = `
          SELECT 
            f.id_fotografie,
            f.url_fotografie,
            u.nume_utilizator as fotograf,
            COUNT(v.id_vot) as voturi_saptamana,
            COUNT(c.id_comparatie) as comparatii_saptamana,
            'cea_mai_votata_general' as tip
          FROM fotografii f
          LEFT JOIN utilizatori u ON f.id_utilizator = u.id_utilizator
          LEFT JOIN voturi_fotografii v ON f.id_fotografie = v.id_fotografie
          LEFT JOIN comparatii_fotografii c ON f.id_fotografie = c.id_fotografie_castigatoare
          WHERE f.id_locatie = ?
          GROUP BY f.id_fotografie
          ORDER BY COUNT(v.id_vot) DESC, COUNT(c.id_comparatie) DESC
          LIMIT 1
        `;

        db.query(allTimeQuery, [idLocatie], (err2, fallbackResults) => {
          if (err2 || !fallbackResults || fallbackResults.length === 0) {
            resolve(null);
          } else {
            resolve(fallbackResults[0]);
          }
        });
      } else {
        resolve(results[0]);
      }
    });
  });
};

// ===== CONTROLLER-UL PENTRU AI =====
export const genereazaDescriereAI = async (req, res) => {
  try {
    const email = req.userEmail; 
    const userId = req.userId;   
    
    if (!email) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email-ul este obligatoriu' 
      });
    }
    
    console.log('🧠 Generez descriere AI pentru:', email);
    
    const query = `
      SELECT DISTINCT 
        l.id_locatie,
        l.denumire_locatie as nume,
        l.tip,
        l.oras_localitate,
        l.judet,
        l.regiune,
        lv.data_vizita
      FROM locatii_vizitate lv
      JOIN locatii l ON l.id_locatie = lv.id_locatie
      WHERE lv.id_utilizator = ?
      ORDER BY lv.data_vizita DESC
    `;
    
    db.query(query, [userId], async (err, locuriVizitate) => {
      if (err) {
        console.error("❌ Eroare la căutarea locurilor vizitate pentru AI:", err);
        return res.status(500).json({
          success: false,
          message: 'Eroare la căutarea datelor'
        });
      }
      
      if (!locuriVizitate || locuriVizitate.length === 0) {
        return res.status(200).json({
          success: true,
          descriere: "Abia începi aventura! Explorează România și vei vedea cum se conturează personalitatea ta de călător.",
          source: 'default'
        });
      }
      
      try {
        const analysis = analyzePersonality(locuriVizitate);
        console.log('Analiză personalizată:', analysis);

        const prompt = buildRomanianPrompt(analysis);
        console.log('🧠 Prompt pentru AI:', prompt);
        
        let descriere;
        let source = 'ai';
        
        try {
          descriere = await generateWithHuggingFace(prompt);
          if (!descriere || descriere.length < 20) {
            throw new Error('Răspuns AI prea scurt');
          }
          
        } catch (aiError) {
          console.warn('AI indisponibil, folosesc fallback:', aiError.message);
          
          descriere = generateFallbackDescription(analysis);
          source = 'fallback';
        }
        
        res.json({
          success: true,
          descriere: descriere,
          source: source,
          analysis: {
            totalVisits: analysis.details.totalVisits,
            dominantType: analysis.dominant,
            regionsExplored: analysis.details.regiuni.size,
            hasContrasts: analysis.details.contraste.length > 0
          }
        });
        
      } catch (analysisError) {
        console.error('Eroare la analiza datelor:', analysisError);
        res.status(500).json({
          success: false,
          message: 'Eroare la generarea descrierii personalizate'
        });
      }
    });
    
  } catch (error) {
    console.error('Eroare generală la generarea descrierii:', error);
    res.status(500).json({
      success: false,
      message: 'Eroare la generarea descrierii personalizate',
      error: error.message
    });
  }
};

// ===== MIDDLEWARE ÎMBUNĂTĂȚIT PENTRU DEBUGGING =====
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.error("❌ Nu s-a găsit token-ul de autentificare");
    return res.status(401).json({ message: 'Token lipsă' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'secret_key', (err, decoded) => {
    if (err) {
      console.error("❌ Token invalid:", err.message);
      return res.status(403).json({ message: 'Token invalid' });
    }

    console.log("✅ Token decodat:", {
      email: decoded.email,
      id_utilizator: decoded.id_utilizator,
      userId: decoded.userId,
      id: decoded.id,
      toate_campurile: decoded
    });

    req.userEmail = decoded.email;
    
    // Încearcă să găsească userId din diferite câmpuri posibile
    req.userId = decoded.id_utilizator || decoded.userId || decoded.id;

    console.log(`🔐 Autentificat: email=${req.userEmail}, userId=${req.userId}`);

    if (!req.userId) {
      console.error("❌ Nu s-a găsit userId în token:", decoded);
      return res.status(400).json({ 
        message: 'Token nu conține ID utilizator valid',
        decoded_token: decoded 
      });
    }

    next();
  });
};

// ===== FUNCȚII EXISTENTE PENTRU TRASEE =====

export const getLocatiiDinTrasee = (req, res) => {
  const email = req.userEmail;
  const userId = req.userId;

  console.log("🔍 Căutare locații din trasee pentru:", email, "userId:", userId);

  if (!userId) {
    console.error("❌ userId este null!", { email, userId });
    return res.status(401).json({ message: "Utilizatorul nu este autentificat corect" });
  }

  // ✅ QUERY CORECTAT - adaugă filtrare după id_utilizator în trasee_locatii
  const queryTrasee = `
    SELECT DISTINCT 
      l.id_locatie,
      l.denumire_locatie as nume,
      l.latitudine as lat,
      l.longitudine as lng,
      l.oras_localitate,
      l.judet,
      l.regiune,
      l.tip,
      
      tl.data_vizita as data_traseu,
      tl.id_traseu,
      
      lv.data_vizita as data_vizita_locatie,
      lv.poza_obiectiv,
      
      -- Verifică dacă este ignorată pentru acest traseu specific
      li_traseu.id_locatie as ignorat_in_traseu,
      li_global.id_locatie as ignorat_global,
      
      CASE 
        WHEN lv.id_locatie IS NOT NULL THEN 'vizitat'
        ELSE 'nedefinit'
      END as status_vizita

    FROM trasee_locatii tl
    JOIN locatii l ON l.id_locatie = tl.id_locatie
    JOIN trasee t ON t.id_traseu = tl.id_traseu
    LEFT JOIN locatii_vizitate lv ON lv.id_locatie = l.id_locatie AND lv.id_utilizator = ?
    
    -- Verifică ignorare pentru acest traseu specific
    LEFT JOIN locatii_ignorate li_traseu ON (
      li_traseu.id_locatie = l.id_locatie 
      AND li_traseu.id_utilizator = ? 
      AND li_traseu.id_traseu = tl.id_traseu
    )
    
    -- Verifică ignorare globală (fără id_traseu)
    LEFT JOIN locatii_ignorate li_global ON (
      li_global.id_locatie = l.id_locatie 
      AND li_global.id_utilizator = ? 
      AND li_global.id_traseu IS NULL
    )
    
    -- ✅ CRUCIAL: Filtrează trasee_locatii doar pentru utilizatorul curent
    WHERE tl.id_utilizator = ?
      AND li_global.id_locatie IS NULL 
      AND li_traseu.id_locatie IS NULL
    
    ORDER BY tl.data_vizita DESC, l.denumire_locatie
  `;

  console.log("🔍 Step 1: Executing query corectat pentru trasee");

  // ✅ Adaugă userId pentru filtrarea trasee_locatii (4 parametri în total acum)
  db.query(queryTrasee, [userId, userId, userId, userId], (err, rezultateTrasee) => {
    if (err) {
      console.error("❌ Eroare la query trasee:", err);
      return res.status(500).json({ 
        message: "Eroare la căutarea locațiilor din trasee",
        error: err.message 
      });
    }

    console.log(`✅ Query trasee executat cu succes: ${rezultateTrasee.length} rezultate pentru utilizatorul ${userId}`);

    // Query-ul pentru locațiile manuale rămâne la fel
    const queryManuale = `
      SELECT DISTINCT 
        l.id_locatie,
        l.denumire_locatie as nume,
        l.latitudine as lat,
        l.longitudine as lng,
        l.oras_localitate,
        l.judet,
        l.regiune,
        l.tip,
        
        lv.data_vizita as data_traseu,
        NULL as id_traseu,
        
        lv.data_vizita as data_vizita_locatie,
        lv.poza_obiectiv,
        
        NULL as ignorat_in_traseu,
        NULL as ignorat_global,
        
        'vizitat' as status_vizita

      FROM locatii_vizitate lv
      JOIN locatii l ON l.id_locatie = lv.id_locatie
      
      WHERE lv.id_utilizator = ?
        AND lv.id_traseu IS NULL
        
      ORDER BY lv.data_vizita DESC
    `;

    console.log("🔍 Step 2: Executing query pentru locații manuale");

    db.query(queryManuale, [userId], (err, rezultateManuale) => {
      if (err) {
        console.error("❌ Eroare la query manuale:", err);
        rezultateManuale = [];
      } else {
        console.log(`✅ Query manuale executat cu succes: ${rezultateManuale.length} rezultate`);
      }

      // COMBINĂ REZULTATELE
      const rezultateCombinate = [
        ...rezultateTrasee.map(loc => ({ ...loc, este_manual: false })),
        ...rezultateManuale.map(loc => ({ ...loc, este_manual: true }))
      ];

      // Procesează rezultatele
      const rezultateCuStatus = rezultateCombinate.map(loc => {
        let dataFinalizare = loc.data_traseu ? new Date(loc.data_traseu) : null;
        
        if (!dataFinalizare || isNaN(dataFinalizare.getTime())) {
          console.warn(`⚠️ Locația "${loc.nume}" nu are data_vizita în trasee_locatii:`, loc.data_traseu);
          dataFinalizare = new Date();
          dataFinalizare.setDate(dataFinalizare.getDate() - 2);
        }
        
        const acum = new Date();
        const diferentaZile = Math.floor((acum - dataFinalizare) / (1000 * 60 * 60 * 24));
        
        // ✅ LOGICA CORECTATĂ:
        const esteVizitat = loc.status_vizita === 'vizitat';
        const esteIgnorat = loc.ignorat_in_traseu !== null || loc.ignorat_global !== null;
        const aMarcat = esteVizitat || esteIgnorat; // Utilizatorul a luat o decizie
        
        return {
          ...loc,
          zile_de_la_finalizare: diferentaZile,
          este_finalizat: diferentaZile >= 0,
          in_perioada_gratie: diferentaZile >= 0 && diferentaZile <= 5,
          dupa_perioada_gratie: diferentaZile > 5,
          poate_adauga_fotografie: diferentaZile >= 0 && diferentaZile <= 5 && !aMarcat,
          poate_marca_status: diferentaZile >= 0 && !aMarcat, // ✅ Poate marca doar dacă NU a marcat încă
          status_final: aMarcat, // ✅ Final doar dacă a marcat (vizitat SAU ignorat)
          arata_butoane: !loc.este_manual && diferentaZile >= 0 && !aMarcat, // ✅ Butoane doar dacă nu a marcat
          id_traseu: loc.id_traseu,
          
          // ✅ Debug info suplimentar
          debug_status: {
            este_vizitat: esteVizitat,
            este_ignorat: esteIgnorat,
            a_marcat: aMarcat,
            diferenta_zile: diferentaZile
          }
        };
      });

      console.log(`✅ Găsite ${rezultateCuStatus.length} locații combinate pentru ${email}:`, {
        trasee: rezultateCuStatus.filter(r => !r.este_manual).length,
        manuale: rezultateCuStatus.filter(r => r.este_manual).length,
        vizitate: rezultateCuStatus.filter(r => r.status_vizita === 'vizitat').length
      });
      
      res.json(rezultateCuStatus);
    });
  });
};

// ===== FUNCȚIE PENTRU VERIFICAREA DATELOR EXISTENTE =====
export const verificaDate = (req, res) => {
  const userId = req.userId;
  
  console.log("🔍 Verificare date pentru userId:", userId);
  
  const queries = [
    {
      name: "utilizatori",
      query: "SELECT id_utilizator, nume_utilizator, email FROM utilizatori WHERE id_utilizator = ?",
      params: [userId]
    },
    {
      name: "trasee", 
      query: "SELECT id_traseu, id_utilizator, denumire_traseu, data_creare FROM trasee WHERE id_utilizator = ?",
      params: [userId]
    },
    {
      name: "trasee_locatii",
      query: `
        SELECT tl.id_traseu, tl.id_locatie, tl.data_vizita, l.denumire_locatie
        FROM trasee_locatii tl 
        JOIN trasee t ON t.id_traseu = tl.id_traseu 
        JOIN locatii l ON l.id_locatie = tl.id_locatie
        WHERE t.id_utilizator = ?
        ORDER BY tl.data_vizita DESC
      `,
      params: [userId]
    },
    {
      name: "locatii_vizitate",
      query: `
        SELECT lv.id_locatie, lv.data_vizita, l.denumire_locatie
        FROM locatii_vizitate lv
        JOIN locatii l ON l.id_locatie = lv.id_locatie  
        WHERE lv.id_utilizator = ?
      `,
      params: [userId]
    },
    {
      name: "locatii_ignorate",
      query: `
        SELECT li.id_locatie, li.data_ignorare, l.denumire_locatie
        FROM locatii_ignorate li
        JOIN locatii l ON l.id_locatie = li.id_locatie
        WHERE li.id_utilizator = ?
      `,
      params: [userId]
    }
  ];
  
  const rezultate = {};
  let completedQueries = 0;
  
  queries.forEach(queryObj => {
    db.query(queryObj.query, queryObj.params, (err, results) => {
      if (err) {
        console.error(`❌ Eroare la ${queryObj.name}:`, err);
        rezultate[queryObj.name] = { error: err.message };
      } else {
        console.log(`✅ ${queryObj.name}: ${results.length} înregistrări`);
        rezultate[queryObj.name] = results;
      }
      
      completedQueries++;
      if (completedQueries === queries.length) {
        res.json({
          message: "Verificare date utilizator",
          userId: userId,
          date: rezultate
        });
      }
    });
  });
};

export const marcheazaLocatieVizitata = (req, res) => {
  const { id_locatie, status, id_traseu } = req.body;
  const email = req.userEmail;
  const idUtilizator = req.userId;

  if (!id_locatie || !status) {
    return res.status(400).json({
      message: "ID locație și status sunt obligatorii"
    });
  }

  if (!idUtilizator) {
    console.error("❌ idUtilizator este null!", { email, idUtilizator });
    return res.status(401).json({
      message: "Utilizatorul nu este autentificat corect"
    });
  }

  console.log(`🏷️ Marchează locația ${id_locatie} ca ${status} pentru ${email} (userId: ${idUtilizator}, traseu: ${id_traseu})`);

  if (status === 'vizitat') {
    const upsertQuery = `
      INSERT INTO locatii_vizitate (id_utilizator, id_locatie, data_vizita)
      VALUES (?, ?, NOW())
      ON DUPLICATE KEY UPDATE 
        data_vizita = NOW()
    `;

    db.query(upsertQuery, [idUtilizator, id_locatie], (err) => {
      if (err) {
        console.error("❌ Eroare la marcarea ca vizitat:", err);
        return res.status(500).json({ message: "Eroare la salvarea statusului" });
      }

      console.log(`✅ Locația ${id_locatie} marcată ca vizitată`);
      res.json({
        message: "Locația marcată ca vizitată",
        status: 'vizitat',
        shouldRemoveFromMap: false
      });
    });

  } else if (status === 'nevizitat') {
    // 1. Șterge din locatii_vizitate (dacă există)
    const deleteVizitQuery = `
      DELETE FROM locatii_vizitate 
      WHERE id_utilizator = ? AND id_locatie = ?
    `;

    // 2. Adaugă în locatii_ignorate cu id_traseu specific
    const ignoreLocationQuery = `
      INSERT INTO locatii_ignorate (id_utilizator, id_locatie, id_traseu, data_ignorare) 
      VALUES (?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE data_ignorare = NOW()
    `;

    db.query(deleteVizitQuery, [idUtilizator, id_locatie], (err) => {
      if (err) {
        console.error("❌ Eroare la ștergerea din locatii_vizitate:", err);
        return res.status(500).json({ message: "Eroare la actualizarea statusului" });
      }

      console.log(`🗑️ Șters din locatii_vizitate pentru userId ${idUtilizator}, locatie ${id_locatie}`);

      // Salvează ignorarea cu id_traseu specific
      const params = [idUtilizator, id_locatie, id_traseu || null];
      
      db.query(ignoreLocationQuery, params, (err) => {
        if (err) {
          console.error("❌ Eroare la ignorarea locației:", err);
          return res.status(500).json({ message: "Eroare la ignorarea locației" });
        }

        console.log(`✅ Locația ${id_locatie} ignorată pentru utilizatorul ${idUtilizator} în traseul ${id_traseu}`);
        res.json({
          message: id_traseu ? 
            "Locația a fost eliminată din acest traseu, dar poate apărea în trasee viitoare" : 
            "Locația a fost eliminată complet de pe hartă",
          status: 'nevizitat',
          shouldRemoveFromMap: true,
          tip_ignorare: id_traseu ? 'per_traseu' : 'global'
        });
      });
    });
  } else {
    res.status(400).json({ message: "Status invalid. Folosește 'vizitat' sau 'nevizitat'" });
  }
};

export const uploadFotografie = (req, res) => {
  const { id_locatie, fotografie_base64, acord_concurs } = req.body;
  const email = req.userEmail;
  const idUtilizator = req.userId;

  // Validări de bază
  if (!id_locatie || !fotografie_base64) {
    console.error("❌ Validare eșuată:", { 
      id_locatie: !!id_locatie, 
      fotografie_base64: !!fotografie_base64,
      fotografie_length: fotografie_base64?.length 
    });
    return res.status(400).json({
      message: "ID locație și fotografia sunt obligatorii"
    });
  }

  if (!idUtilizator) {
    console.error("❌ idUtilizator este null!", { email, idUtilizator });
    return res.status(401).json({
      message: "Utilizatorul nu este autentificat corect"
    });
  }

  console.log(`📸 Upload fotografie pentru locația ${id_locatie} de la ${email}`);
  console.log(`🏆 Acord concurs: ${acord_concurs ? 'DA' : 'NU'}`);
  console.log(`📏 Dimensiune fotografie: ${fotografie_base64.length} caractere`);

  // Verifică dimensiunea pentru LONGTEXT
  const maxSize = 16 * 1024 * 1024; // 16MB în caractere
  if (fotografie_base64.length > maxSize) {
    console.error(`❌ Fotografia este prea mare: ${fotografie_base64.length} > ${maxSize}`);
    return res.status(400).json({
      message: `Fotografia este prea mare. Dimensiunea actuală: ${(fotografie_base64.length / (1024 * 1024)).toFixed(2)}MB. Dimensiunea maximă acceptată: 16MB.`,
      detalii: {
        dimensiune_actuala: fotografie_base64.length,
        dimensiune_maxima: maxSize,
        dimensiune_mb: (fotografie_base64.length / (1024 * 1024)).toFixed(2)
      }
    });
  }

  // Verifică dacă fotografia este valid base64
  try {
    if (!fotografie_base64.startsWith('data:image/')) {
      console.error("❌ Fotografia nu are formatul base64 corect");
      return res.status(400).json({
        message: "Formatul fotografiei nu este valid. Trebuie să fie base64."
      });
    }

    // Extrage doar partea base64
    const base64Data = fotografie_base64.split(',')[1];
    if (!base64Data) {
      throw new Error("Nu s-a putut extrage data base64");
    }

    // Testează decodarea base64
    Buffer.from(base64Data, 'base64');
    console.log("✅ Fotografia este un base64 valid");

  } catch (error) {
    console.error("❌ Eroare validare base64:", error);
    return res.status(400).json({
      message: "Fotografia nu este în format base64 valid"
    });
  }

  // ✅ SALVARE ÎN locatii_vizitate (ÎNTOTDEAUNA)
  const locatiiQuery = `
    INSERT INTO locatii_vizitate (id_utilizator, id_locatie, data_vizita, poza_obiectiv)
    VALUES (?, ?, NOW(), ?)
    ON DUPLICATE KEY UPDATE 
      data_vizita = NOW(),
      poza_obiectiv = VALUES(poza_obiectiv)
  `;

  console.log("📝 Salvare în locatii_vizitate...");

  db.query(locatiiQuery, [idUtilizator, id_locatie, fotografie_base64], (err, result) => {
    if (err) {
      console.error("❌ Eroare la salvarea în locatii_vizitate:", {
        code: err.code,
        errno: err.errno,
        sqlMessage: err.sqlMessage,
        dimensiune_fotografie: fotografie_base64.length
      });

      // Mesaje specifice pentru diferite tipuri de erori
      if (err.code === 'ER_DATA_TOO_LONG') {
        return res.status(400).json({ 
          message: "Fotografia este prea mare pentru baza de date. Încearcă o imagine mai mică.",
          eroare_tehnica: "Coloana nu poate stoca atât de multe date",
          dimensiune_actuala: fotografie_base64.length,
          dimensiune_mb: (fotografie_base64.length / (1024 * 1024)).toFixed(2)
        });
      }

      return res.status(500).json({ 
        message: "Eroare la salvarea fotografiei",
        eroare_tehnica: process.env.NODE_ENV === 'development' ? err.sqlMessage : "Eroare internă"
      });
    }

    console.log(`✅ Fotografia salvată în locatii_vizitate pentru locația ${id_locatie}:`, {
      affectedRows: result.affectedRows,
      insertId: result.insertId,
      changedRows: result.changedRows
    });

    // ✅ DACĂ UTILIZATORUL A ACCEPTAT CONCURSUL - SALVARE ÎN fotografii_locatii
    if (acord_concurs) {
      console.log("🏆 Utilizatorul a acceptat concursul - salvez în fotografii_locatii...");
      
      const concursQuery = `
        INSERT INTO fotografii_locatii (id_utilizator, id_locatie, url_fotografie, wins_count, total_comparisons, data_upload)
        VALUES (?, ?, ?, 0, 0, NOW())
        ON DUPLICATE KEY UPDATE 
          url_fotografie = VALUES(url_fotografie),
          data_upload = NOW()
      `;

      db.query(concursQuery, [idUtilizator, id_locatie, fotografie_base64], (concursErr, concursResult) => {
        if (concursErr) {
          console.error("❌ Eroare la salvarea în fotografii_locatii:", concursErr);
          // Nu opresc procesul - fotografia personală a fost salvată
          
          finalizareRaspuns(result, false, "Fotografia salvată, dar nu a putut fi adăugată la concurs");
          return;
        }

        console.log(`✅ Fotografia adăugată la concurs:`, {
          affectedRows: concursResult.affectedRows,
          insertId: concursResult.insertId
        });

        finalizareRaspuns(result, true, "Fotografia salvată și adăugată la concurs!");
      });
    } else {
      console.log("📸 Utilizatorul NU a acceptat concursul - doar salvare personală");
      finalizareRaspuns(result, false, "Fotografia salvată în profilul personal");
    }

  });

  // ✅ FUNCȚIE PENTRU FINALIZAREA RĂSPUNSULUI (MUTATĂ AFARĂ)
  function finalizareRaspuns(locatiiResult, participaConcurs, mesajConcurs) {
    // ACORDĂ 1 PUNCT PENTRU UPLOAD FOTOGRAFIE
    const puncteQuery = `
      UPDATE utilizatori 
      SET 
        puncte = IFNULL(puncte, 0) + 1,
        puncte_actualizate = IFNULL(puncte_actualizate, 0) + 1
      WHERE id_utilizator = ?
    `;

    console.log(`🎁 Acordare punct pentru upload fotografie (user: ${idUtilizator})`);

    db.query(puncteQuery, [idUtilizator], (punktErr, punktResult) => {
      if (punktErr) {
        console.error("❌ Eroare la acordarea punctelor:", punktErr);
        
        return res.json({
          message: "Fotografia încărcată cu succes",
          status: 'vizitat',
          puncte_acordate: false,
          eroare_puncte: "Eroare la actualizarea punctelor",
          concurs: {
            participare: participaConcurs,
            mesaj: mesajConcurs
          },
          detalii: {
            rows_affected: locatiiResult.affectedRows,
            dimensiune_fotografie: fotografie_base64.length,
            dimensiune_mb: (fotografie_base64.length / (1024 * 1024)).toFixed(2)
          }
        });
      }

      console.log(`✅ 1 punct acordat cu succes pentru user ${idUtilizator}`);

      // ✅ RĂSPUNS FINAL DE SUCCES
      res.json({
        message: participaConcurs ? 
          "Fotografia încărcată cu succes și adăugată la concurs! Ai primit 1 punct! 🏆" :
          "Fotografia încărcată cu succes! Ai primit 1 punct! 📸",
        status: 'vizitat',
        puncte_acordate: true,
        puncte_primite: 1,
        concurs: {
          participare: participaConcurs,
          mesaj: participaConcurs ? 
            "Fotografia ta participă la concurs! Mult noroc! 🏆" : 
            "Fotografia rămâne în profilul tău personal 📸"
        },
        detalii: {
          rows_affected: locatiiResult.affectedRows,
          dimensiune_fotografie: fotografie_base64.length,
          dimensiune_mb: (fotografie_base64.length / (1024 * 1024)).toFixed(2)
        }
      });
    });
  }
};

//FUNCTIE Pentru a OFERI UN SCOR UNEI Locatii
export const salveazaRatingLocatie = (req, res) => {
  const { id_locatie, rating } = req.body;
  const idUtilizator = req.userId;
  const email = req.userEmail;

  if (!id_locatie || !rating || rating < 1 || rating > 5) {
    return res.status(400).json({
      message: "ID locație și rating (1-5) sunt obligatorii"
    });
  }

  if (!idUtilizator) {
    return res.status(401).json({
      message: "Utilizatorul nu este autentificat corect"
    });
  }

  console.log(`⭐ Încercare salvare rating ${rating} pentru locația ${id_locatie} de la ${email}`);

  // 🔒 VERIFICĂ DACĂ A PUTUT DA RATING (a vizitat locația)
  const checkVizitedQuery = `
    SELECT poza_obiectiv 
    FROM locatii_vizitate 
    WHERE id_utilizator = ? AND id_locatie = ?
  `;

  db.query(checkVizitedQuery, [idUtilizator, id_locatie], (checkErr, checkResults) => {
    if (checkErr) {
      console.error("❌ Eroare la verificarea vizitei:", checkErr);
      return res.status(500).json({ message: "Eroare la verificarea vizitei" });
    }

    if (checkResults.length === 0) {
      console.log(`❌ Utilizatorul ${email} încearcă să dea rating fără să fi vizitat locația ${id_locatie}`);
      return res.status(403).json({
        message: "Nu poți da rating unei locații pe care nu ai vizitat-o!"
      });
    }

    const pozaObiectiv = checkResults[0].poza_obiectiv;

    // 🔒 VERIFICĂ DACĂ A MAI DAT RATING (prin marker în poza_obiectiv)
    if (pozaObiectiv && pozaObiectiv.includes('RATING_GIVEN')) {
      console.log(`❌ Utilizatorul ${email} a mai dat deja rating pentru locația ${id_locatie}`);
      return res.status(409).json({
        message: "Ai dat deja rating pentru această locație! Nu poți schimba rating-ul.",
        dejaRating: true
      });
    }

    console.log(`✅ Utilizatorul are dreptul să dea rating pentru locația ${id_locatie}`);

    // 2. Obține scorul și count-ul actual din TRASEE (câte ori apare locația în trasee)
    const getCurrentScoreQuery = `
      SELECT scor, 
             (SELECT COUNT(*) 
              FROM trasee_locatii tl 
              WHERE tl.id_locatie = ?) as rating_count
      FROM locatii 
      WHERE id_locatie = ?
    `;

    db.query(getCurrentScoreQuery, [id_locatie, id_locatie], (getErr, scoreResults) => {
      if (getErr) {
        console.error("❌ Eroare la obținerea scorului actual:", getErr);
        return res.status(500).json({ message: "Eroare la obținerea scorului actual" });
      }

      if (scoreResults.length === 0) {
        return res.status(404).json({ message: "Locația nu a fost găsită" });
      }

      const scorActual = scoreResults[0].scor || 0;
      const countTrasee = scoreResults[0].rating_count || 0;

      console.log(`📊 Scor actual: ${scorActual}, Count trasee: ${countTrasee}`);

      if (countTrasee === 0) {
        console.log(`❌ Locația ${id_locatie} nu apare în niciun traseu`);
        return res.status(400).json({ 
          message: "Locația nu apare în niciun traseu - nu poate primi rating" 
        });
      }

      // 🧮 CALCULEAZĂ NOUL SCOR cu FORMULA TA CORECTĂ
      // scor_nou = (scor_vechi * (count_trasee-1) + rating_nou) / count_trasee
      const scorNou = countTrasee === 1 ? 
        rating : // Primul rating ever pentru această locație
        ((scorActual * (countTrasee - 1) + rating) / countTrasee);

      console.log(`🔢 Calcul nou: (${scorActual} * ${countTrasee - 1} + ${rating}) / ${countTrasee} = ${scorNou}`);

      // 3. Actualizează scorul în tabela locatii
      const updateScorQuery = `
        UPDATE locatii 
        SET scor = ?
        WHERE id_locatie = ?
      `;

      db.query(updateScorQuery, [scorNou, id_locatie], (updateErr, updateResult) => {
        if (updateErr) {
          console.error("❌ Eroare la actualizarea scorului:", updateErr);
          return res.status(500).json({ message: "Eroare la salvarea rating-ului" });
        }

        if (updateResult.affectedRows === 0) {
          return res.status(404).json({ message: "Locația nu a fost găsită pentru actualizare" });
        }

        // 4. 🔒 MARCHEAZĂ CĂ A DAT RATING în poza_obiectiv
        let newPozaObiectiv;
        if (pozaObiectiv && pozaObiectiv !== 'rating_marker') {
          // Are deja o fotografie, adaugă marker-ul
          newPozaObiectiv = pozaObiectiv + '_RATING_GIVEN';
        } else {
          // Nu are fotografie, doar marker-ul de rating
          newPozaObiectiv = 'RATING_GIVEN';
        }

        const markRatingQuery = `
          UPDATE locatii_vizitate 
          SET poza_obiectiv = ?
          WHERE id_utilizator = ? AND id_locatie = ?
        `;

        db.query(markRatingQuery, [newPozaObiectiv, idUtilizator, id_locatie], (markErr) => {
          if (markErr) {
            console.error("❌ Eroare la marcarea rating-ului:", markErr);
            // Nu opresc procesul - scorul a fost actualizat cu succes
          }

          console.log(`✅ Rating ${rating} salvat pentru locația ${id_locatie}`);
          console.log(`📊 Scor nou: ${scorNou.toFixed(2)} (din ${countTrasee} ${countTrasee === 1 ? 'traseu' : 'trasee'})`);
          
          res.json({
            message: "Rating salvat cu succes! Nu mai poți schimba acest rating. ⭐",
            rating: rating,
            scorNou: Number(scorNou).toFixed(2),
            countTrasee: countTrasee,
            finalRating: true // Marchează că e final, nu se mai poate schimba
          });
        });
      });
    });
  });
};

// ✅ FUNCȚIE OPȚIONALĂ PENTRU VERIFICAREA PUNCTELOR UTILIZATORULUI
export const getPuncteUtilizator = (req, res) => {
  const idUtilizator = req.userId;

  if (!idUtilizator) {
    return res.status(401).json({
      message: "Utilizatorul nu este autentificat"
    });
  }

  const query = `
    SELECT 
      puncte,
      puncte_actualizate,
      nume_utilizator,
      prenume_utilizator,
      email
    FROM utilizatori 
    WHERE id_utilizator = ?
  `;

  db.query(query, [idUtilizator], (err, results) => {
    if (err) {
      console.error("❌ Eroare la obținerea punctelor:", err);
      return res.status(500).json({
        message: "Eroare la obținerea punctelor utilizatorului"
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Utilizatorul nu a fost găsit"
      });
    }

    const user = results[0];
    const puncteActualizate = user.puncte_actualizate || 0;
    
    console.log(`📊 Puncte utilizator ${idUtilizator}: ${user.puncte} total, ${puncteActualizate} actualizate`);

    // ✅ VERIFICĂ DACĂ TREBUIE RESETAT LA 25 PUNCTE
    if (puncteActualizate >= 25) {
      console.log(`🎉 LEVEL UP! User ${idUtilizator} a atins ${puncteActualizate} puncte, resetez la 0`);
      
      // Calculez câte level-uri complete a făcut
      const leveluriComplete = Math.floor(puncteActualizate / 25);
      const puncteRamase = puncteActualizate % 25;
      
      // Resetez puncte_actualizate la punctele rămase (de obicei 0 dacă exact 25, 50, etc.)
      const resetQuery = `
        UPDATE utilizatori 
        SET puncte_actualizate = ?
        WHERE id_utilizator = ?
      `;

      db.query(resetQuery, [puncteRamase, idUtilizator], (resetErr, resetResult) => {
        if (resetErr) {
          console.error("❌ Eroare la resetarea punctelor:", resetErr);
          return res.status(500).json({
            message: "Eroare la resetarea punctelor"
          });
        }

        console.log(`✅ Puncte resetate cu succes pentru user ${idUtilizator}: ${puncteRamase}`);

        // ✅ RĂSPUNS CU INFORMAȚII ABOUT LEVEL-UP
        res.json({
          success: true,
          level_up: true,
          puncte: {
            puncte_totale: user.puncte || 0,
            puncte_actualizate_vechi: puncteActualizate,
            puncte_actualizate_noi: puncteRamase,
            leveluri_complete: leveluriComplete,
            nume_complet: `${user.prenume_utilizator || ''} ${user.nume_utilizator || ''}`.trim(),
            email: user.email
          },
          mesaj: `Felicitări! Ai completat ${leveluriComplete} nivel(uri) și ai fost resetat!`,
          recompensa: {
            leveluri_castigate: leveluriComplete,
            puncte_resetate: puncteActualizate - puncteRamase
          }
        });
      });

    } else {
      // ✅ RĂSPUNS NORMAL (fără level-up)
      const punctePanaLaLevelUp = 25 - puncteActualizate;
      
      res.json({
        success: true,
        level_up: false,
        puncte: {
          puncte_totale: user.puncte || 0,
          puncte_actualizate: puncteActualizate,
          puncte_pana_la_level_up: punctePanaLaLevelUp,
          progres_procent: Math.round((puncteActualizate / 25) * 100),
          nume_complet: `${user.prenume_utilizator || ''} ${user.nume_utilizator || ''}`.trim(),
          email: user.email
        },
        mesaj: `Îți mai trebuie ${punctePanaLaLevelUp} puncte pentru level-up!`
      });
    }
  });
};

// Funcție helper pentru a verifica structura tabelei
export const verificaStructuraTabela = (req, res) => {
  const checkTableQuery = "DESCRIBE locatii_vizitate";
  
  db.query(checkTableQuery, (err, results) => {
    if (err) {
      console.error("❌ Eroare la verificarea structurii tabelei:", err);
      return res.status(500).json({ message: "Eroare la verificarea bazei de date" });
    }

    const pozaColumn = results.find(col => col.Field === 'poza_obiectiv');
    
    res.json({
      message: "Structura tabelei locatii_vizitate",
      coloane: results,
      coloana_poza: pozaColumn,
      recomandare: pozaColumn?.Type === 'varchar(255)' ? 
        "Modifică coloana la LONGTEXT pentru imagini: ALTER TABLE locatii_vizitate MODIFY COLUMN poza_obiectiv LONGTEXT;" : 
        "Structura este OK pentru imagini"
    });
  });
};

// ===== FUNCȚII EXISTENTE PENTRU PROFIL =====

export const getLocuriVizitate = (req, res) => {
  const email = req.userEmail;
  const userId = req.userId;

  console.log("📍 Căutare locuri vizitate pentru:", email);

  const query = `
    SELECT DISTINCT 
      l.id_locatie,
      l.denumire_locatie as nume,
      l.latitudine as lat,
      l.longitudine as lng,
      l.oras_localitate,
      l.judet,
      l.regiune,
      l.tip,
      lv.data_vizita
    FROM locatii_vizitate lv
    JOIN locatii l ON l.id_locatie = lv.id_locatie
    WHERE lv.id_utilizator = ?
    ORDER BY lv.data_vizita DESC
  `;

  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error("❌ Eroare la căutarea locurilor vizitate:", err);
      return res.status(500).json({ message: "Eroare la căutarea locurilor vizitate" });
    }

    console.log(`✅ Găsite ${results.length} locuri vizitate pentru ${email}`);
    res.json(results);
  });
};

// ===== ÎNLOCUIEȘTE COMPLET FUNCȚIA getRecomandari DIN profilController.js =====


export const getRecomandari = async (req, res) => {
  try {
    console.log('💡 === CERERE PENTRU RECOMANDĂRI CU FALLBACK MEMORY ===');

    const { algorithm = 'hybrid', limit = 12 } = req.query;
    const userId = req.userId;
    const limitParsed = Number.isInteger(parseInt(limit)) ? parseInt(limit) : 12;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Autentificare necesară pentru recomandări'
      });
    }

    console.log(`🔍 Generez recomandări ${algorithm} pentru user ${userId}, limit: ${limitParsed}`);

    // ✅ DECLARAȚIE VARIABILE
    let recomandariQuery;
    let params;

    // TIPURILE DE RECOMANDĂRI
    switch (algorithm) {
      case 'content':
        recomandariQuery = `
          SELECT DISTINCT
            l.id_locatie,
            l.denumire_locatie as nume,
            l.oras_localitate,
            l.judet,
            l.regiune,
            l.tip,
            COALESCE(l.scor, 0) as scor_mediu,
            'content-based' as algorithm_used,
            CASE 
              WHEN l.tip IN (
                SELECT DISTINCT l2.tip FROM locatii_vizitate lv2 
                JOIN locatii l2 ON l2.id_locatie = lv2.id_locatie 
                WHERE lv2.id_utilizator = ?
              ) THEN CONCAT('Îți place ', l.tip, ' - locație similară!')
              ELSE 'Recomandare bazată pe preferințe'
            END as recommendation_reason
          FROM locatii l
          WHERE l.tip IN (
            SELECT DISTINCT l2.tip FROM locatii_vizitate lv2 
            JOIN locatii l2 ON l2.id_locatie = lv2.id_locatie 
            WHERE lv2.id_utilizator = ?
          )
          AND l.id_locatie NOT IN (
            SELECT COALESCE(lv.id_locatie, 0) FROM locatii_vizitate lv WHERE lv.id_utilizator = ?
          )
          AND l.id_locatie NOT IN (
            SELECT COALESCE(li.id_locatie, 0) FROM locatii_ignorate li WHERE li.id_utilizator = ?
          )
          AND COALESCE(l.scor, 0) >= 3.0
          ORDER BY COALESCE(l.scor, 0) DESC, l.denumire_locatie ASC
          LIMIT ?
        `;
        params = [userId, userId, userId, userId, limitParsed];
        break;

      case 'collaborative':
        recomandariQuery = `
          SELECT DISTINCT
            l.id_locatie,
            l.denumire_locatie as nume,
            l.oras_localitate,
            l.judet,
            l.regiune,
            l.tip,
            COALESCE(l.scor, 0) as scor_mediu,
            'collaborative' as algorithm_used,
            'Recomandat de călători cu gusturi similare' as recommendation_reason
          FROM locatii l
          JOIN locatii_vizitate lv ON l.id_locatie = lv.id_locatie
          WHERE lv.id_utilizator IN (
            SELECT DISTINCT lv2.id_utilizator
            FROM locatii_vizitate lv1
            JOIN locatii_vizitate lv2 ON lv1.id_locatie = lv2.id_locatie
            WHERE lv1.id_utilizator = ? AND lv2.id_utilizator != ?
          )
          AND l.id_locatie NOT IN (
            SELECT COALESCE(lv3.id_locatie, 0) FROM locatii_vizitate lv3 WHERE lv3.id_utilizator = ?
          )
          AND l.id_locatie NOT IN (
            SELECT COALESCE(li.id_locatie, 0) FROM locatii_ignorate li WHERE li.id_utilizator = ?
          )
          AND COALESCE(l.scor, 0) >= 3.0
          GROUP BY l.id_locatie
          ORDER BY COUNT(lv.id_utilizator) DESC, COALESCE(l.scor, 0) DESC
          LIMIT ?
        `;
        params = [userId, userId, userId, userId, limitParsed];
        break;

      case 'geographical':
        recomandariQuery = `
          SELECT DISTINCT
            l.id_locatie,
            l.denumire_locatie as nume,
            l.oras_localitate,
            l.judet,
            l.regiune,
            l.tip,
            COALESCE(l.scor, 0) as scor_mediu,
            'geographical' as algorithm_used,
            CONCAT('Continuă explorarea în ', l.regiune) as recommendation_reason
          FROM locatii l
          WHERE (l.judet IN (
            SELECT DISTINCT l2.judet FROM locatii_vizitate lv2 
            JOIN locatii l2 ON l2.id_locatie = lv2.id_locatie 
            WHERE lv2.id_utilizator = ?
          ) OR l.regiune IN (
            SELECT DISTINCT l2.regiune FROM locatii_vizitate lv2 
            JOIN locatii l2 ON l2.id_locatie = lv2.id_locatie 
            WHERE lv2.id_utilizator = ?
          ))
          AND l.id_locatie NOT IN (
            SELECT COALESCE(lv.id_locatie, 0) FROM locatii_vizitate lv WHERE lv.id_utilizator = ?
          )
          AND l.id_locatie NOT IN (
            SELECT COALESCE(li.id_locatie, 0) FROM locatii_ignorate li WHERE li.id_utilizator = ?
          )
          AND COALESCE(l.scor, 0) >= 3.0
          ORDER BY COALESCE(l.scor, 0) DESC, l.denumire_locatie ASC
          LIMIT ?
        `;
        params = [userId, userId, userId, userId, limitParsed];
        break;

      case 'hybrid':
      default:
        recomandariQuery = `
          SELECT DISTINCT
            l.id_locatie,
            l.denumire_locatie as nume,
            l.oras_localitate,
            l.judet,
            l.regiune,
            l.tip,
            COALESCE(l.scor, 0) as scor_mediu,
            'hybrid' as algorithm_used,
            'Recomandat special pentru tine' as recommendation_reason,
            (
              CASE 
                WHEN l.tip IN (
                  SELECT DISTINCT l2.tip FROM locatii_vizitate lv2 
                  JOIN locatii l2 ON l2.id_locatie = lv2.id_locatie 
                  WHERE lv2.id_utilizator = ?
                ) THEN 3
                ELSE 0
              END +
              CASE 
                WHEN l.judet IN (
                  SELECT DISTINCT l2.judet FROM locatii_vizitate lv2 
                  JOIN locatii l2 ON l2.id_locatie = lv2.id_locatie 
                  WHERE lv2.id_utilizator = ?
                ) THEN 2
                ELSE 0
              END +
              (COALESCE(l.scor, 0) * 0.5)
            ) as compatibility_score
          FROM locatii l
          WHERE l.id_locatie NOT IN (
            SELECT COALESCE(lv.id_locatie, 0) FROM locatii_vizitate lv WHERE lv.id_utilizator = ?
          )
          AND l.id_locatie NOT IN (
            SELECT COALESCE(li.id_locatie, 0) FROM locatii_ignorate li WHERE li.id_utilizator = ?
          )
          AND COALESCE(l.scor, 0) >= 3.0
          ORDER BY compatibility_score DESC, COALESCE(l.scor, 0) DESC
          LIMIT ?
        `;
        params = [userId, userId, userId, userId, limitParsed];
        break;
    }

    // ✅ FOLOSEȘTE PARAMETRII CORECȚI PENTRU FIECARE ALGORITM
    db.query(recomandariQuery, params, async (err, results) => {
      if (err) {
        console.error('❌ Eroare la query recomandări:', err);
        return res.status(500).json({ 
          success: false, 
          error: 'Eroare la obținerea recomandărilor' 
        });
      }

      console.log(`📊 Query recomandări găsit ${results.length} locații`);

      try {
        // ✅ PROCESARE CU FALLBACK PENTRU ERORI DE MEMORY
        const recomandariCuPoze = await Promise.all(
          results.map(async (locatie, index) => {
            try {
              console.log(`🏆 [${index + 1}/${results.length}] Căutare poza pentru ${locatie.nume} (ID: ${locatie.id_locatie})`);
              
              let pozaLunii;
              
              try {
                // ✅ ÎNCEARCĂ PRIMA DATĂ CU QUERY-UL OPTIMIZAT
                pozaLunii = await getFotografieLuna(locatie.id_locatie);
              } catch (memoryError) {
                if (memoryError.code === 'ER_OUT_OF_SORTMEMORY') {
                  console.warn(`⚠️ Memory error pentru ${locatie.nume}, încerc versiunea simplă...`);
                  
                  try {
                    // ✅ FALLBACK LA VERSIUNEA SIMPLĂ
                    pozaLunii = await getFotografieLunaSimple(locatie.id_locatie);
                  } catch (simpleError) {
                    console.warn(`⚠️ Și versiunea simplă a eșuat pentru ${locatie.nume}:`, simpleError.message);
                    pozaLunii = null;
                  }
                } else {
                  throw memoryError; // Re-throw dacă nu e problemă de memorie
                }
              }
              
              return {
                ...locatie,
                scor: locatie.scor_mediu ? parseFloat(locatie.scor_mediu).toFixed(1) : '0.0',
                poza_lunii: pozaLunii ? {
                  id_fotografie: pozaLunii.id_fotografie,
                  url_fotografie: pozaLunii.url_fotografie,
                  fotograf: pozaLunii.fotograf,
                  voturi_luna: pozaLunii.voturi_luna,
                  comparatii_luna: pozaLunii.comparatii_luna,
                  rata_succes_luna: pozaLunii.rata_succes_luna,
                  total_voturi_ever: pozaLunii.total_voturi_ever,
                  total_comparatii_ever: pozaLunii.total_comparatii_ever,
                  rata_succes_ever: pozaLunii.rata_succes_ever,
                  tip: pozaLunii.tip,
                  data_upload: pozaLunii.data_upload
                } : null
              };
            } catch (pozaError) {
              console.warn(`⚠️ Nu s-a putut încărca poza pentru ${locatie.nume}:`, pozaError.message);
              return {
                ...locatie,
                scor: locatie.scor_mediu ? parseFloat(locatie.scor_mediu).toFixed(1) : '0.0',
                poza_lunii: null
              };
            }
          })
        );

        const locatiiCuPoze = recomandariCuPoze.filter(r => r.poza_lunii).length;
        const locatiiCuErori = recomandariCuPoze.filter(r => !r.poza_lunii).length;

        console.log(`✅ Procesare completă: ${recomandariCuPoze.length} recomandări, ${locatiiCuPoze} cu poze, ${locatiiCuErori} cu erori`);

        res.json({
          success: true,
          recomandari: recomandariCuPoze,
          metadata: {
            algorithm_used: algorithm,
            total_results: recomandariCuPoze.length,
            user_id: userId,
            include_monthly_photos: true,
            photos_found: locatiiCuPoze,
            photos_failed: locatiiCuErori,
            memory_optimized: true,
            timestamp: new Date().toISOString()
          }
        });

      } catch (processingError) {
        console.error('❌ Eroare procesare poze:', processingError);

        // ✅ FALLBACK COMPLET FĂRĂ POZE
        const fallback = results.map(locatie => ({
          ...locatie,
          scor: locatie.scor_mediu ? parseFloat(locatie.scor_mediu).toFixed(1) : '0.0',
          poza_lunii: null
        }));

        res.json({
          success: true,
          recomandari: fallback,
          metadata: {
            algorithm_used: algorithm,
            total_results: fallback.length,
            user_id: userId,
            include_monthly_photos: false,
            warning: 'Pozele lunii nu au putut fi încărcate din cauza limitărilor de memorie',
            error: processingError.message,
            fallback_mode: true
          }
        });
      }
    });

  } catch (error) {
    console.error('❌ Eroare generală recomandări:', error);
    res.status(500).json({
      success: false,
      error: 'Eroare la generarea recomandărilor'
    });
  }
};


// ✅ FUNCȚIE HELPER SIMPLĂ PENTRU MOTIVE
function getRecommendationReasonSimple(algorithm, tip, regiune) {
  const reasons = {
    hybrid: [
      'Recomandat special pentru tine',
      'Combinație perfectă pentru preferințele tale',
      'Algoritm inteligent sugerează această locație'
    ],
    content: [
      `Perfect pentru iubitorii de ${tip?.toLowerCase() || 'aventuri'}`,
      'Bazat pe preferințele tale anterioare',
      'În stilul locurilor pe care le iubești'
    ],
    collaborative: [
      'Recomandat de călători cu gusturi similare',
      'Popular printre exploratori ca tine',
      'Descoperit de utilizatori cu interese comune'
    ],
    geographical: [
      regiune ? `Continuă explorarea în ${regiune}` : 'În zona ta preferată',
      'Apropiat de locurile pe care le-ai vizitat',
      'Perfect pentru următoarea ta aventură'
    ]
  };

  const algorithmReasons = reasons[algorithm] || reasons.hybrid;
  return algorithmReasons[Math.floor(Math.random() * algorithmReasons.length)];
}

// ✅ FUNCȚIE DE DEBUGGING
export const debugRecomandari = (req, res) => {
  const userId = req.userId;
  
  console.log(`🔧 DEBUG recomandări pentru user ${userId}`);
  
  // Test foarte simplu
  const debugQuery = `
    SELECT 
      COUNT(*) as total_locatii,
      COUNT(CASE WHEN scor >= 3.0 THEN 1 END) as locatii_bune,
      AVG(scor) as scor_mediu,
      MAX(scor) as scor_maxim,
      MIN(scor) as scor_minim
    FROM locatii
  `;
  
  db.query(debugQuery, (err, result) => {
    if (err) {
      console.error('❌ Eroare debug:', err);
      return res.status(500).json({ 
        error: 'Eroare debug', 
        details: err.message 
      });
    }
    
    console.log('📊 Statistici locații:', result[0]);
    
    // Test vizite utilizator
    const viziteQuery = `
      SELECT COUNT(*) as locuri_vizitate 
      FROM locatii_vizitate 
      WHERE id_utilizator = ?
    `;
    
    db.query(viziteQuery, [userId], (err2, result2) => {
      if (err2) {
        console.error('❌ Eroare vizite:', err2);
        return res.status(500).json({ 
          error: 'Eroare vizite', 
          details: err2.message 
        });
      }
      
      console.log('👤 Vizite utilizator:', result2[0]);
      
      res.json({
        success: true,
        debug: {
          statistici_locatii: result[0],
          vizite_utilizator: result2[0],
          user_id: userId,
          timestamp: new Date().toISOString()
        }
      });
    });
  });
};

export const getStatisticiUtilizator = (req, res) => {
  const email = req.userEmail;
  const userId = req.userId;

  const query = `
    SELECT 
      u.id_utilizator,
      u.nume_utilizator,
      u.email,
      COUNT(DISTINCT lv.id_locatie) as locuri_vizitate,
      COUNT(DISTINCT tl.id_traseu) as trasee_salvate,
      GROUP_CONCAT(DISTINCT l.regiune) as regiuni_vizitate
    FROM utilizatori u
    LEFT JOIN locatii_vizitate lv ON u.id_utilizator = lv.id_utilizator
    LEFT JOIN trasee_locatii tl ON tl.id_locatie = lv.id_locatie
    LEFT JOIN locatii l ON l.id_locatie = lv.id_locatie
    WHERE u.id_utilizator = ?
    GROUP BY u.id_utilizator
  `;

  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error("❌ Eroare la căutarea statisticilor:", err);
      return res.status(500).json({ message: "Eroare la căutarea statisticilor" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Utilizatorul nu a fost găsit" });
    }

    console.log(`✅ Statistici pentru ${email}:`, results[0]);
    res.json(results[0]);
  });
};

// Helper pentru generarea motivului recomandării
const getRecommendationReason = (source, tip, regiune) => {
  const reasons = {
    content: [
      `Bazat pe preferința ta pentru ${tip}`,
      `Ți-a plăcut ${regiune}, iată ceva similar`,
      `Perfect pentru gusturile tale de ${tip.toLowerCase()}`
    ],
    collaborative: [
      `Recomandat de călători cu gusturi similare`,
      `Popular printre cei care vizitează ${tip.toLowerCase()}`,
      `Descoperit de exploratori ca tine`
    ],
    hybrid: [
      `Combinație perfectă pentru preferințele tale`,
      `Match ideal bazat pe istoricul tău`,
      `Algoritmul nostru crede că îți va plăcea`
    ],
    geographical: [
      `În zona ta preferată: ${regiune}`,
      `Apropiat de locurile pe care le-ai vizitat`,
      `Continuă explorarea în ${regiune}`
    ]
  };

  const sourceReasons = reasons[source] || reasons.content;
  return sourceReasons[Math.floor(Math.random() * sourceReasons.length)];
};

// 1. Content-Based Filtering
const getContentBasedRecommendations = (userId, limit = 10) => {
  return new Promise((resolve, reject) => {
    // Pas 1: Găsește preferințele utilizatorului
    const userPreferencesQuery = `
      SELECT 
        l.tip,
        l.regiune,
        COUNT(*) as frecventa,
        AVG(l.scor) as scor_mediu
      FROM locatii_vizitate lv
      JOIN locatii l ON lv.id_locatie = l.id_locatie
      WHERE lv.id_utilizator = ?
      GROUP BY l.tip, l.regiune
      ORDER BY frecventa DESC, scor_mediu DESC
    `;

    db.query(userPreferencesQuery, [userId], (err, preferences) => {
      if (err) return reject(err);

      if (preferences.length === 0) {
        // Fallback la top-rated
        return getTopRatedRecommendations(userId, limit).then(resolve).catch(reject);
      }

      // Calculează score-urile pentru tipuri și regiuni
      let tipScores = {};
      let regiuneScores = {};
      
      preferences.forEach(pref => {
        tipScores[pref.tip] = (tipScores[pref.tip] || 0) + pref.frecventa * 2;
        regiuneScores[pref.regiune] = (regiuneScores[pref.regiune] || 0) + pref.frecventa;
      });

      const tipuriPreferate = Object.keys(tipScores).slice(0, 3);
      const regiuniPreferate = Object.keys(regiuneScores).slice(0, 3);

      if (tipuriPreferate.length === 0) {
        return getTopRatedRecommendations(userId, limit).then(resolve).catch(reject);
      }

      const recommendationsQuery = `
        SELECT DISTINCT 
          l.id_locatie,
          l.denumire_locatie as nume,
          l.oras_localitate,
          l.judet,
          l.regiune,
          l.tip,
          l.scor,
          l.latitudine,
          l.longitudine,
          CASE 
            WHEN l.tip IN (${tipuriPreferate.map(() => '?').join(',')}) THEN 3
            ELSE 1
          END +
          CASE 
            WHEN l.regiune IN (${regiuniPreferate.map(() => '?').join(',')}) THEN 2
            ELSE 0
          END +
          (l.scor * 0.5) as compatibility_score
        FROM locatii l
        WHERE l.id_locatie NOT IN (
          SELECT COALESCE(lv.id_locatie, 0) 
          FROM locatii_vizitate lv 
          WHERE lv.id_utilizator = ?
        )
        AND l.id_locatie NOT IN (
          SELECT COALESCE(li.id_locatie, 0) 
          FROM locatii_ignorate li 
          WHERE li.id_utilizator = ?
        )
        AND l.scor >= 3.5
        ORDER BY compatibility_score DESC, l.scor DESC
        LIMIT ?
      `;

      const queryParams = [...tipuriPreferate, ...regiuniPreferate, userId, userId, limit];

      db.query(recommendationsQuery, queryParams, (err, recommendations) => {
        if (err) return reject(err);
        
        const enrichedRecommendations = recommendations.map(rec => ({
          ...rec,
          recommendation_reason: getRecommendationReason('content', rec.tip, rec.regiune),
          algorithm_used: 'content-based'
        }));
        
        console.log(`✅ Content-based: ${enrichedRecommendations.length} recomandări`);
        resolve(enrichedRecommendations);
      });
    });
  });
};

// 2. Collaborative Filtering
const getCollaborativeRecommendations = (userId, limit = 10) => {
  return new Promise((resolve, reject) => {
    // Găsește utilizatori similari
    const similarUsersQuery = `
      SELECT 
        lv2.id_utilizator as similar_user_id,
        COUNT(DISTINCT lv1.id_locatie) as locuri_comune
      FROM locatii_vizitate lv1
      JOIN locatii_vizitate lv2 ON lv1.id_locatie = lv2.id_locatie 
      WHERE lv1.id_utilizator = ? 
        AND lv2.id_utilizator != ?
      GROUP BY lv2.id_utilizator
      HAVING locuri_comune >= 2
      ORDER BY locuri_comune DESC
      LIMIT 10
    `;

    db.query(similarUsersQuery, [userId, userId], (err, similarUsers) => {
      if (err) return reject(err);

      if (similarUsers.length === 0) {
        return getContentBasedRecommendations(userId, limit).then(resolve).catch(reject);
      }

      const similarUserIds = similarUsers.map(u => u.similar_user_id);
      
      const collaborativeQuery = `
        SELECT DISTINCT 
          l.id_locatie,
          l.denumire_locatie as nume,
          l.oras_localitate,
          l.judet,
          l.regiune,
          l.tip,
          l.scor,
          l.latitudine,
          l.longitudine,
          COUNT(lv.id_utilizator) as popularitate_similari
        FROM locatii l
        JOIN locatii_vizitate lv ON l.id_locatie = lv.id_locatie
        WHERE lv.id_utilizator IN (${similarUserIds.map(() => '?').join(',')})
          AND l.id_locatie NOT IN (
            SELECT COALESCE(lv2.id_locatie, 0) 
            FROM locatii_vizitate lv2 
            WHERE lv2.id_utilizator = ?
          )
          AND l.id_locatie NOT IN (
            SELECT COALESCE(li.id_locatie, 0) 
            FROM locatii_ignorate li 
            WHERE li.id_utilizator = ?
          )
          AND l.scor >= 3.5
        GROUP BY l.id_locatie
        ORDER BY popularitate_similari DESC, l.scor DESC
        LIMIT ?
      `;

      const queryParams = [...similarUserIds, userId, userId, limit];

      db.query(collaborativeQuery, queryParams, (err, recommendations) => {
        if (err) return reject(err);
        
        const enrichedRecommendations = recommendations.map(rec => ({
          ...rec,
          recommendation_reason: getRecommendationReason('collaborative', rec.tip, rec.regiune),
          algorithm_used: 'collaborative'
        }));
        
        console.log(`✅ Collaborative: ${enrichedRecommendations.length} recomandări`);
        resolve(enrichedRecommendations);
      });
    });
  });
};

// 3. Geographical Recommendations
const getGeographicalRecommendations = (userId, limit = 10) => {
  return new Promise((resolve, reject) => {
    // Găsește județele și regiunile preferate
    const locationPatternsQuery = `
      SELECT 
        l.regiune,
        l.judet,
        COUNT(*) as frecventa
      FROM locatii_vizitate lv
      JOIN locatii l ON lv.id_locatie = l.id_locatie
      WHERE lv.id_utilizator = ?
      GROUP BY l.regiune, l.judet
      ORDER BY frecventa DESC
      LIMIT 5
    `;

    db.query(locationPatternsQuery, [userId], (err, patterns) => {
      if (err) return reject(err);

      if (patterns.length === 0) {
        return getTopRatedRecommendations(userId, limit).then(resolve).catch(reject);
      }

      const judetePrefs = [...new Set(patterns.map(p => p.judet))].slice(0, 3);
      const regiuniPrefs = [...new Set(patterns.map(p => p.regiune))].slice(0, 2);

      const geoRecommendationsQuery = `
        SELECT DISTINCT 
          l.id_locatie,
          l.denumire_locatie as nume,
          l.oras_localitate,
          l.judet,
          l.regiune,
          l.tip,
          l.scor,
          l.latitudine,
          l.longitudine,
          CASE 
            WHEN l.judet IN (${judetePrefs.map(() => '?').join(',')}) THEN 3
            WHEN l.regiune IN (${regiuniPrefs.map(() => '?').join(',')}) THEN 2
            ELSE 1
          END as geo_score
        FROM locatii l
        WHERE l.id_locatie NOT IN (
          SELECT COALESCE(lv.id_locatie, 0) FROM locatii_vizitate lv WHERE lv.id_utilizator = ?
        )
        AND l.id_locatie NOT IN (
          SELECT COALESCE(li.id_locatie, 0) FROM locatii_ignorate li WHERE li.id_utilizator = ?
        )
        AND l.scor >= 3.5
        AND (
          l.judet IN (${judetePrefs.map(() => '?').join(',')}) OR
          l.regiune IN (${regiuniPrefs.map(() => '?').join(',')})
        )
        ORDER BY geo_score DESC, l.scor DESC
        LIMIT ?
      `;

      const queryParams = [...judetePrefs, ...regiuniPrefs, userId, userId, ...judetePrefs, ...regiuniPrefs, limit];

      db.query(geoRecommendationsQuery, queryParams, (err, recommendations) => {
        if (err) return reject(err);
        
        const enrichedRecommendations = recommendations.map(rec => ({
          ...rec,
          recommendation_reason: getRecommendationReason('geographical', rec.tip, rec.regiune),
          algorithm_used: 'geographical'
        }));
        
        console.log(`✅ Geographical: ${enrichedRecommendations.length} recomandări`);
        resolve(enrichedRecommendations);
      });
    });
  });
};

// 4. Top Rated Fallback
const getTopRatedRecommendations = (userId, limit = 10) => {
  return new Promise((resolve, reject) => {
    const topRatedQuery = `
      SELECT DISTINCT 
        l.id_locatie,
        l.denumire_locatie as nume,
        l.oras_localitate,
        l.judet,
        l.regiune,
        l.tip,
        l.scor,
        l.latitudine,
        l.longitudine
      FROM locatii l
      WHERE l.id_locatie NOT IN (
        SELECT COALESCE(lv.id_locatie, 0) FROM locatii_vizitate lv WHERE lv.id_utilizator = ?
      )
      AND l.id_locatie NOT IN (
        SELECT COALESCE(li.id_locatie, 0) FROM locatii_ignorate li WHERE li.id_utilizator = ?
      )
      AND l.scor >= 4.0
      ORDER BY l.scor DESC, RAND()
      LIMIT ?
    `;

    db.query(topRatedQuery, [userId, userId, limit], (err, recommendations) => {
      if (err) return reject(err);
      
      const enrichedRecommendations = recommendations.map(rec => ({
        ...rec,
        recommendation_reason: `Top rated cu ${rec.scor} stele`,
        algorithm_used: 'top-rated'
      }));
      
      console.log(`✅ Top-rated: ${enrichedRecommendations.length} recomandări`);
      resolve(enrichedRecommendations);
    });
  });
};

// 5. Hybrid System
const getHybridRecommendations = async (userId, limit = 12) => {
  try {
    console.log(`🤖 Generez recomandări hibride pentru user ${userId}`);
    
    // Obține recomandări din mai multe sisteme în paralel
    const [contentRecs, collaborativeRecs, geoRecs] = await Promise.allSettled([
      getContentBasedRecommendations(userId, Math.ceil(limit * 0.5)),
      getCollaborativeRecommendations(userId, Math.ceil(limit * 0.4)),
      getGeographicalRecommendations(userId, Math.ceil(limit * 0.3))
    ]);

    // Combină rezultatele
    const combined = new Map();
    
    // Adaugă content-based cu weight mare
    if (contentRecs.status === 'fulfilled') {
      contentRecs.value.forEach(rec => {
        combined.set(rec.id_locatie, {
          ...rec,
          final_score: (rec.compatibility_score || rec.scor) * 1.3,
          source_priority: 'content'
        });
      });
    }

    // Adaugă collaborative
    if (collaborativeRecs.status === 'fulfilled') {
      collaborativeRecs.value.forEach(rec => {
        const existing = combined.get(rec.id_locatie);
        if (existing) {
          existing.final_score += rec.scor * 0.8;
          existing.algorithm_used = 'hybrid';
          existing.recommendation_reason = getRecommendationReason('hybrid', rec.tip, rec.regiune);
        } else {
          combined.set(rec.id_locatie, {
            ...rec,
            final_score: rec.scor * 1.1,
            source_priority: 'collaborative'
          });
        }
      });
    }

    // Adaugă geographical
    if (geoRecs.status === 'fulfilled') {
      geoRecs.value.forEach(rec => {
        const existing = combined.get(rec.id_locatie);
        if (existing) {
          existing.final_score += rec.geo_score || 1;
          existing.algorithm_used = 'hybrid';
          existing.recommendation_reason = getRecommendationReason('hybrid', rec.tip, rec.regiune);
        } else {
          combined.set(rec.id_locatie, {
            ...rec,
            final_score: rec.scor,
            source_priority: 'geographical'
          });
        }
      });
    }

    // Sortează și limitează
    const finalRecommendations = Array.from(combined.values())
      .sort((a, b) => b.final_score - a.final_score)
      .slice(0, limit)
      .map(rec => {
        // Curăță obiectul
        const { compatibility_score, geo_score, final_score, source_priority, ...cleanRec } = rec;
        return cleanRec;
      });

    console.log(`✅ Hibrid: ${finalRecommendations.length} recomandări finale`);
    return finalRecommendations;

  } catch (error) {
    console.error('❌ Eroare la recomandările hibride:', error);
    return getTopRatedRecommendations(userId, limit);
  }
};

//FUNCTIE ADAUGARE POZA PROFIL
export const uploadAvatar = (req, res) => {
  const { avatar } = req.body;
  const email = req.userEmail;
  const userId = req.userId;

  console.log(`📸 Upload avatar pentru utilizatorul: ${email}`);

  if (!avatar) {
    return res.status(400).json({
      message: "Avatar-ul este obligatoriu"
    });
  }

  if (!userId) {
    return res.status(401).json({
      message: "Utilizatorul nu este autentificat corect"
    });
  }

  // Verifică dimensiunea
  const maxSize = 16 * 1024 * 1024; // 16MB
  if (avatar.length > maxSize) {
    return res.status(400).json({
      message: "Avatar-ul este prea mare. Dimensiunea maximă este 16MB."
    });
  }

  // Verifică formatul
  if (!avatar.startsWith('data:image/')) {
    return res.status(400).json({
      message: "Formatul avatar-ului nu este valid. Trebuie să fie o imagine base64."
    });
  }

  // Actualizează avatar-ul în baza de date (coloana 'poza')
  const updateQuery = `
    UPDATE utilizatori 
    SET poza = ? 
    WHERE id_utilizator = ?
  `;

  console.log("📝 Actualizare avatar în coloana 'poza' pentru userId:", userId);

  db.query(updateQuery, [avatar, userId], (err, result) => {
    if (err) {
      console.error("❌ Eroare la salvarea avatar-ului:", err);
      return res.status(500).json({ 
        message: "Eroare la salvarea avatar-ului"
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Utilizatorul nu a fost găsit"
      });
    }

    console.log(`✅ Avatar salvat cu succes pentru utilizatorul ${email}`);

    res.json({
      message: "Avatar actualizat cu succes",
      detalii: {
        userId: userId,
        email: email,
        dimensiune_avatar: avatar.length
      }
    });
  });
};

// Funcție pentru obținerea profilului cu avatar
export const getProfile = (req, res) => {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({
      message: "Utilizatorul nu este autentificat"
    });
  }

  const query = `
    SELECT 
      id_utilizator,
      nume_utilizator,
      email,
      poza,
      data_creare,
      prenume_utilizator,
      puncte,
      puncte_actualizate
    FROM utilizatori 
    WHERE id_utilizator = ?
  `;

  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error("❌ Eroare la obținerea profilului:", err);
      return res.status(500).json({ 
        message: "Eroare la obținerea profilului" 
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Utilizatorul nu a fost găsit"
      });
    }

    const user = results[0];
    console.log(`✅ Profil obținut pentru ${user.email}, poza: ${user.poza ? 'prezent' : 'absent'}`);

    res.json({
      message: "Profil obținut cu succes",
      user: {
        id: user.id_utilizator,
        nume: user.nume_utilizator,
        email: user.email,
        avatar: user.poza, // ✅ MAPEAZĂ poza -> avatar pentru frontend
        data_creare: user.data_creare,
        prenume: user.prenume_utilizator,
        puncte:user.puncte,
        puncte_actualizate:user.puncte_actualizate
      }
    });
  });
};

//PENTRU CHESTIONARUL DE A MARCA MANUAL O LOCATIE VIZITATA - VERSIUNEA CORECTATĂ
export const locationController = {
  // Obține toate regiunile
  getRegiuni: (req, res) => {
    try {
      console.log('🔍 Cerere pentru regiuni...');
      
      const query = `
        SELECT DISTINCT regiune 
        FROM locatii 
        WHERE regiune IS NOT NULL AND regiune != ''
        ORDER BY regiune
      `;
      
      db.query(query, (err, rows) => {
        if (err) {
          console.error('❌ Eroare la obținerea regiunilor:', err);
          return res.status(500).json({ error: 'Eroare la obținerea regiunilor' });
        }
        
        const regiuni = rows.map(row => row.regiune);
        console.log(`✅ Regiuni obținute: ${regiuni.length} - ${regiuni.join(', ')}`);
        res.json(regiuni);
      });
      
    } catch (error) {
      console.error('❌ Eroare la obținerea regiunilor:', error);
      res.status(500).json({ error: 'Eroare la obținerea regiunilor' });
    }
  },

  // Obține județele (opțional filtrate după regiune)
  getJudete: (req, res) => {
    try {
      console.log('🔍 Cerere pentru județe...');
      const { regiune } = req.query;
      
      let query = `
        SELECT DISTINCT judet 
        FROM locatii 
        WHERE judet IS NOT NULL AND judet != ''
      `;
      let params = [];
      
      if (regiune) {
        query += ` AND regiune = ?`;
        params.push(regiune);
      }
      
      query += ` ORDER BY judet`;
      
      db.query(query, params, (err, rows) => {
        if (err) {
          console.error('❌ Eroare la obținerea județelor:', err);
          return res.status(500).json({ error: 'Eroare la obținerea județelor' });
        }
        
        const judete = rows.map(row => row.judet);
        console.log(`✅ Județe obținute pentru regiunea "${regiune || 'toate'}": ${judete.length}`);
        res.json(judete);
      });
      
    } catch (error) {
      console.error('❌ Eroare la obținerea județelor:', error);
      res.status(500).json({ error: 'Eroare la obținerea județelor' });
    }
  },

  // Obține localitățile (opțional filtrate după județ)
  getLocalitati: (req, res) => {
    try {
      console.log('🔍 Cerere pentru localități...');
      const { judet } = req.query;
      
      let query = `
        SELECT DISTINCT oras_localitate 
        FROM locatii 
        WHERE oras_localitate IS NOT NULL AND oras_localitate != ''
      `;
      let params = [];
      
      if (judet) {
        query += ` AND judet = ?`;
        params.push(judet);
      }
      
      query += ` ORDER BY oras_localitate`;
      
      db.query(query, params, (err, rows) => {
        if (err) {
          console.error('❌ Eroare la obținerea localităților:', err);
          return res.status(500).json({ error: 'Eroare la obținerea localităților' });
        }
        
        const localitati = rows.map(row => row.oras_localitate);
        console.log(`✅ Localități obținute pentru județul "${judet || 'toate'}": ${localitati.length}`);
        res.json(localitati);
      });
      
    } catch (error) {
      console.error('❌ Eroare la obținerea localităților:', error);
      res.status(500).json({ error: 'Eroare la obținerea localităților' });
    }
  },

  // Obține obiectivele turistice (filtrate după localitate și/sau județ)
  getObiective: (req, res) => {
    try {
      console.log('🔍 Cerere pentru obiective...');
      const { oras_localitate, judet } = req.query;
      
      // ✅ CORECTAT: folosește numele exact de coloane din tabela ta
      let query = `
        SELECT 
          id_locatie, 
          denumire_locatie as nume, 
          tip, 
          latitudine as lat, 
          longitudine as lng, 
          regiune, 
          judet, 
          oras_localitate,
          scor,
          pet_friendly,
          kid_friendly,
          accesibility
        FROM locatii 
        WHERE denumire_locatie IS NOT NULL AND denumire_locatie != ''
      `;
      let params = [];
      
      if (oras_localitate) {
        query += ` AND oras_localitate = ?`;
        params.push(oras_localitate);
      }
      
      if (judet) {
        query += ` AND judet = ?`;
        params.push(judet);
      }
      
      query += ` ORDER BY denumire_locatie`;
      
      console.log(`🔍 Query obiective:`, query);
      console.log(`🔍 Parametri:`, params);
      
      db.query(query, params, (err, rows) => {
        if (err) {
          console.error('❌ Eroare la obținerea obiectivelor:', err);
          return res.status(500).json({ 
            error: 'Eroare la obținerea obiectivelor',
            details: err.message 
          });
        }
        
        console.log(`✅ Obiective obținute pentru "${oras_localitate || 'toate localitățile'}" din "${judet || 'toate județele'}": ${rows.length}`);
        
        // Adaugă info suplimentară pentru fiecare obiectiv
        const obiectiveImbunatatite = rows.map(obj => ({
          ...obj,
          description: `${obj.nume} - ${obj.tip}${obj.scor ? ` (${obj.scor}★)` : ''}`,
          features: {
            pet_friendly: !!obj.pet_friendly,
            kid_friendly: !!obj.kid_friendly,
            accessible: !!obj.accesibility
          }
        }));
        
        res.json(obiectiveImbunatatite);
      });
      
    } catch (error) {
      console.error('❌ Eroare la obținerea obiectivelor:', error);
      res.status(500).json({ 
        error: 'Eroare la obținerea obiectivelor',
        details: error.message 
      });
    }
  },

  // Adaugă locația manuală ca vizitată
  adaugaLocatieManuala: (req, res) => {
    try {
      const email = req.userEmail;
      const userId = req.userId;   
      const { id_locatie } = req.body;
      
      console.log(`📍 Adăugare locație manuală: locatie=${id_locatie}, user=${email}, userId=${userId}`);
      
      // Validare input
      if (!id_locatie) {
        return res.status(400).json({ error: 'ID-ul locației este necesar' });
      }
      
      if (!userId) {
        return res.status(401).json({ error: 'Utilizatorul nu este autentificat corect' });
      }
      
      // PASUL 1: Verifică dacă locația există în tabela locatii
      const checkLocationQuery = 'SELECT * FROM locatii WHERE id_locatie = ?';
      
      db.query(checkLocationQuery, [id_locatie], (err, locatieRows) => {
        if (err) {
          console.error('❌ Eroare la verificarea locației:', err);
          return res.status(500).json({ 
            error: 'Eroare la verificarea locației',
            details: err.message 
          });
        }
        
        if (locatieRows.length === 0) {
          console.log(`❌ Locația ${id_locatie} nu a fost găsită în baza de date`);
          return res.status(404).json({ error: 'Locația nu a fost găsită' });
        }
        
        const locatie = locatieRows[0];
        console.log(`✅ Locația găsită: ${locatie.denumire_locatie}`);
        
        // PASUL 2: Verifică dacă utilizatorul nu a vizitat deja această locație
        const checkExistingQuery = `
          SELECT id_locatie, id_utilizator 
          FROM locatii_vizitate 
          WHERE id_utilizator = ? AND id_locatie = ?
        `;
        
        console.log(`🔍 Verific duplicatele cu query:`, checkExistingQuery);
        console.log(`🔍 Parametri: userId=${userId}, id_locatie=${id_locatie}`);
        
        db.query(checkExistingQuery, [userId, id_locatie], (err, existaRows) => {
          if (err) {
            console.error('❌ Eroare la verificarea duplicatelor:', err);
            return res.status(500).json({ 
              error: 'Eroare la verificarea duplicatelor',
              details: err.message,
              query: checkExistingQuery,
              params: [userId, id_locatie]
            });
          }
          
          console.log(`✅ Rezultat verificare duplicat: ${existaRows.length} rows găsite`);
          
          if (existaRows.length > 0) {
            console.log(`⚠️ Locația ${id_locatie} deja vizitată de utilizatorul ${userId}`);
            return res.status(400).json({ 
              error: 'Ai vizitat deja această locație',
              details: 'Această locație se află deja în lista ta de locuri vizitate'
            });
          }
          
          // PASUL 3: Adaugă locația ca vizitată
          const insertQuery = `
            INSERT INTO locatii_vizitate 
            (id_locatie, id_utilizator, data_vizita, id_traseu) 
            VALUES (?, ?, NOW(), NULL)
          `;
          
          console.log(`💾 Inserez cu query:`, insertQuery);
          console.log(`💾 Parametri: id_locatie=${id_locatie}, id_utilizator=${userId}`);
          
          db.query(insertQuery, [id_locatie, userId], (err, insertResult) => {
            if (err) {
              console.error('❌ Eroare la adăugarea locației manuale:', err);
              
              // Detectează erori specifice de bază de date
              if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ 
                  error: 'Locația este deja în lista ta de locuri vizitate' 
                });
              }
              
              if (err.code === 'ER_NO_SUCH_TABLE') {
                return res.status(500).json({
                  error: 'Tabela locatii_vizitate nu există în baza de date'
                });
              }
              
              if (err.code === 'ER_BAD_FIELD_ERROR') {
                return res.status(500).json({
                  error: 'Coloană inexistentă în tabela locatii_vizitate',
                  details: err.message
                });
              }
              
              return res.status(500).json({ 
                error: 'Eroare la adăugarea locației',
                details: process.env.NODE_ENV === 'development' ? err.message : 'Eroare internă de server'
              });
            }
            
            console.log(`✅ Locația ${id_locatie} (${locatie.denumire_locatie}) adăugată manual pentru userId ${userId}`);
            console.log(`📊 Insert result:`, insertResult);
            
            res.json({ 
              success: true, 
              message: 'Locația a fost adăugată cu succes în lista ta de locuri vizitate',
              locatie: {
                id_locatie: id_locatie,
                id_utilizator: userId,
                nume: locatie.denumire_locatie,
                judet: locatie.judet,
                oras_localitate: locatie.oras_localitate,
                regiune: locatie.regiune,
                tip: locatie.tip,
                lat: locatie.latitudine,
                lng: locatie.longitudine,
                status_vizita: 'vizitat',
                data_vizita: new Date().toISOString(),
                id_traseu: null
              }
            });
          });
        });
      });
      
    } catch (error) {
      console.error('❌ Eroare generală la adăugarea locației manuale:', error);
      res.status(500).json({ 
        error: 'Eroare la adăugarea locației',
        details: process.env.NODE_ENV === 'development' ? error.message : 'Eroare internă de server'
      });
    }
  }
};