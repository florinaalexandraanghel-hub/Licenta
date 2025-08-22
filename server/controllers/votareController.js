import db from "../config/database.js";


//  FUNCȚIA PENTRU OBȚINEREA COMPARAȚIEI (GET /api/vot/comparatie)
export const getComparatie = async (req, res) => {
  try {
    console.log('🎯 === CERERE PENTRU COMPARAȚIE POZE ===');

    const { id_locatie } = req.query;
    const userId = req.userId; // ID-ul utilizatorului curent autentificat

    console.log(`🔒 Utilizatorul ${userId || 'ANONIM'} caută comparații`);

    // Construim dinamic WHERE-ul
    const locatieFilter = id_locatie ? 'AND f1.id_locatie = ?' : '';
    
    //  EXCLUDEM pozele utilizatorului curent
    const excludeOwnPhotos = userId ? 'AND f1.id_utilizator != ? AND f2.id_utilizator != ?' : '';
    
    //  EXCLUDEM perechile deja votate de utilizatorul curent
    const excludeVotedPairs = userId ? `
      AND NOT EXISTS (
        SELECT 1 FROM istoricul_voturilor iv 
        WHERE iv.id_utilizator_votant = ? 
        AND (
          (iv.id_fotografie_castigatoare = f1.id_fotografie AND iv.id_fotografie_perdanta = f2.id_fotografie) 
          OR 
          (iv.id_fotografie_castigatoare = f2.id_fotografie AND iv.id_fotografie_perdanta = f1.id_fotografie)
        )
      )
    ` : '';

    const query = `
      SELECT 
        f1.id_fotografie as id_foto1,
        f1.url_fotografie as url_foto1,
        f1.id_utilizator as user1,

        f2.id_fotografie as id_foto2,
        f2.url_fotografie as url_foto2,
        f2.id_utilizator as user2,

        l.id_locatie,
        l.denumire_locatie as locatie,
        l.judet,
        l.oras_localitate,
        l.regiune,
        
        -- ✅ Calculez statisticile din istoricul_voturilor
        (SELECT COUNT(*) FROM istoricul_voturilor WHERE id_fotografie_castigatoare = f1.id_fotografie) as wins1,
        (SELECT COUNT(*) FROM istoricul_voturilor WHERE id_fotografie_castigatoare = f1.id_fotografie OR id_fotografie_perdanta = f1.id_fotografie) as comparisons1,
        
        (SELECT COUNT(*) FROM istoricul_voturilor WHERE id_fotografie_castigatoare = f2.id_fotografie) as wins2,
        (SELECT COUNT(*) FROM istoricul_voturilor WHERE id_fotografie_castigatoare = f2.id_fotografie OR id_fotografie_perdanta = f2.id_fotografie) as comparisons2

      FROM fotografii_locatii f1
      JOIN fotografii_locatii f2 ON (
        f1.id_locatie = f2.id_locatie 
        AND f1.id_fotografie != f2.id_fotografie
      )
      JOIN locatii l ON l.id_locatie = f1.id_locatie
      WHERE f1.id_fotografie < f2.id_fotografie
      ${excludeOwnPhotos}
      ${excludeVotedPairs}
      ${locatieFilter}
      ORDER BY RAND()
      LIMIT 1
    `;

    // Construim parametrii dinamici
    let params = [];
    
    if (userId) {
      params.push(userId, userId); // Pentru excludeOwnPhotos
      params.push(userId); // Pentru excludeVotedPairs
    }
    
    if (id_locatie) {
      params.push(id_locatie); // Pentru locatieFilter
    }

    console.log('🔍 Query params:', params);

    db.query(query, params, (err, results) => {
      if (err) {
        console.error('❌ Eroare la obținerea comparației:', err);
        return res.status(500).json({
          error: 'Eroare la obținerea fotografiilor pentru comparație'
        });
      }

      if (results.length === 0) {
        console.log(`⚠️ Nu există comparații disponibile pentru utilizatorul ${userId || 'ANONIM'}`);
        return res.status(404).json({
          error: 'Nu există fotografii disponibile pentru comparație',
          mesaj: 'Nu sunt disponibile noi comparații. Ai votat deja toate perechile disponibile sau nu sunt suficiente fotografii de la alți utilizatori.'
        });
      }

      const comparatie = results[0];
      console.log(`✅ Comparație găsită pentru ${comparatie.locatie}:`, {
        foto1_id: comparatie.id_foto1,
        foto1_user: comparatie.user1,
        foto2_id: comparatie.id_foto2,
        foto2_user: comparatie.user2,
        locatie: comparatie.locatie,
        current_user: userId || 'ANONIM'
      });

      // ✅ Verificare suplimentară pentru siguranță
      if (userId && (comparatie.user1 === userId || comparatie.user2 === userId)) {
        console.error('🚨 EROARE: Se încearcă afișarea propriei poze!', {
          userId,
          user1: comparatie.user1,
          user2: comparatie.user2
        });
        return res.status(500).json({
          error: 'Eroare de securitate detectată',
          mesaj: 'Nu poți vota propriile fotografii.'
        });
      }

      console.log('✅ Trimitem răspunsul cu comparația...');

      res.json({
        success: true,
        comparatie: {
          locatie: {
            id: comparatie.id_locatie,
            nume: comparatie.locatie,
            judet: comparatie.judet,
            oras: comparatie.oras_localitate,
            regiune: comparatie.regiune
          },
          foto1: {
            id: comparatie.id_foto1,
            url: comparatie.url_foto1,
            wins: comparatie.wins1,
            comparisons: comparatie.comparisons1,
            user_id: comparatie.user1
          },
          foto2: {
            id: comparatie.id_foto2,
            url: comparatie.url_foto2,
            wins: comparatie.wins2,
            comparisons: comparatie.comparisons2,
            user_id: comparatie.user2
          }
        }
      });
    });

  } catch (error) {
    console.error('❌ Eroare generală la comparație:', error);
    res.status(500).json({
      error: 'Eroare la obținerea comparației',
      details: error.message
    });
  }
};

//  FUNCȚIA PENTRU PROCESAREA VOTULUI (POST /api/vot/voteaza)
export const procesareVot = async (req, res) => {
  try {
    console.log('🗳️ === PROCESARE VOT ===');
    console.log('Request body:', req.body);
    console.log('User ID din middleware:', req.userId);
    
    const { id_foto_castigatoare, id_foto_perdante } = req.body;
    const userId = req.userId;

    // Validare input
    if (!id_foto_castigatoare || !id_foto_perdante) {
      return res.status(400).json({
        error: 'id_foto_castigatoare și id_foto_perdante sunt obligatorii'
      });
    }

    if (id_foto_castigatoare === id_foto_perdante) {
      return res.status(400).json({
        error: 'Fotografiile trebuie să fie diferite'
      });
    }

    if (!userId) {
      return res.status(401).json({
        error: 'Autentificare necesară pentru a vota'
      });
    }

    // ✅ VERIFICARE: utilizatorul nu poate vota propriile poze
    const checkOwnershipQuery = `
      SELECT id_utilizator FROM fotografii_locatii 
      WHERE id_fotografie IN (?, ?) AND id_utilizator = ?
    `;

    db.query(checkOwnershipQuery, [id_foto_castigatoare, id_foto_perdante, userId], (err, ownershipResults) => {
      if (err) {
        console.error('❌ Eroare la verificarea proprietății fotografiilor:', err);
        return res.status(500).json({ error: 'Eroare la verificarea datelor' });
      }

      if (ownershipResults.length > 0) {
        console.log('🚨 TENTATIVĂ DE FRAUDĂ: utilizatorul încearcă să voteze propriile poze!', {
          userId,
          foto_castigatoare: id_foto_castigatoare,
          foto_perdanta: id_foto_perdante
        });
        return res.status(403).json({
          error: 'Nu poți vota propriile fotografii',
          mesaj: 'Sistemul a detectat o încercare de auto-votare.'
        });
      }

      // ✅ VERIFICARE: utilizatorul nu a votat deja această pereche
      const checkAlreadyVotedQuery = `
        SELECT id_vot FROM istoricul_voturilor 
        WHERE id_utilizator_votant = ? 
        AND (
          (id_fotografie_castigatoare = ? AND id_fotografie_perdanta = ?) 
          OR 
          (id_fotografie_castigatoare = ? AND id_fotografie_perdanta = ?)
        )
      `;

      db.query(checkAlreadyVotedQuery, [
        userId, 
        id_foto_castigatoare, id_foto_perdante,
        id_foto_perdante, id_foto_castigatoare
      ], (err, alreadyVotedResults) => {
        if (err) {
          console.error('❌ Eroare la verificarea votului anterior:', err);
          return res.status(500).json({ error: 'Eroare la verificarea istoricului' });
        }

        if (alreadyVotedResults.length > 0) {
          console.log('⚠️ Utilizatorul a mai votat această pereche:', {
            userId,
            foto_castigatoare: id_foto_castigatoare,
            foto_perdanta: id_foto_perdante
          });
          return res.status(409).json({
            error: 'Ai votat deja această comparație',
            mesaj: 'Nu poți vota de mai multe ori aceeași pereche de fotografii.'
          });
        }

        // ✅ Obțin id_locatie pentru a o salva în istoric
        const getLocationQuery = `
          SELECT id_locatie FROM fotografii_locatii 
          WHERE id_fotografie = ?
        `;

        db.query(getLocationQuery, [id_foto_castigatoare], (err, locationResults) => {
          if (err) {
            console.error('❌ Eroare la obținerea locației:', err);
            return res.status(500).json({ error: 'Eroare la obținerea datelor locației' });
          }

          if (locationResults.length === 0) {
            return res.status(404).json({ error: 'Fotografia câștigătoare nu a fost găsită' });
          }

          const id_locatie = locationResults[0].id_locatie;

          // ✅ SALVEZ VOTUL în istoricul_voturilor (NU modific fotografii_locatii)
          const insertVoteQuery = `
            INSERT INTO istoricul_voturilor (
              id_utilizator_votant, 
              id_fotografie_castigatoare, 
              id_fotografie_perdanta, 
              id_locatie, 
              data_vot
            ) VALUES (?, ?, ?, ?, NOW())
          `;

          db.query(insertVoteQuery, [userId, id_foto_castigatoare, id_foto_perdante, id_locatie], (err, insertResult) => {
            if (err) {
              console.error('❌ Eroare la salvarea votului:', err);
              return res.status(500).json({ error: 'Eroare la salvarea votului' });
            }

            console.log(`✅ Vot salvat cu succes în istoric: foto ${id_foto_castigatoare} vs foto ${id_foto_perdante} (user: ${userId})`);
            
            res.json({
              success: true,
              message: 'Vot înregistrat cu succes',
              id_vot: insertResult.insertId,
              id_foto_castigatoare,
              id_foto_perdante,
              id_locatie
            });
          });
        });
      });
    });

  } catch (error) {
    console.error('❌ Eroare generală la procesarea votului:', error);
    res.status(500).json({
      error: 'Eroare la procesarea votului',
      details: error.message
    });
  }
};

//  FUNCȚIA PENTRU STATISTICI (cu calculare din istoric)
export const getStatistici = async (req, res) => {
  try {
    console.log('📊 Cerere pentru statistici votare');

    const statisticiQuery = `
      SELECT 
        (SELECT COUNT(DISTINCT id_fotografie) FROM fotografii_locatii) as total_fotografii,
        COUNT(*) as total_voturi,
        COUNT(DISTINCT id_utilizator_votant) as utilizatori_votanti,
        COUNT(DISTINCT id_locatie) as locatii_votate,
        COUNT(DISTINCT id_fotografie_castigatoare) as fotografii_cu_voturi
      FROM istoricul_voturilor
    `;

    db.query(statisticiQuery, (err, results) => {
      if (err) {
        console.error('❌ Eroare la obținerea statisticilor:', err);
        return res.status(500).json({
          error: 'Eroare la obținerea statisticilor'
        });
      }

      const stats = results[0];
      
      console.log('✅ Statistici generate:', stats);

      res.json({
        success: true,
        statistici: {
          total_fotografii: parseInt(stats.total_fotografii) || 0,
          total_voturi: parseInt(stats.total_voturi) || 0,
          utilizatori_votanti: parseInt(stats.utilizatori_votanti) || 0,
          locatii_votate: parseInt(stats.locatii_votate) || 0,
          fotografii_cu_voturi: parseInt(stats.fotografii_cu_voturi) || 0
        }
      });
    });

  } catch (error) {
    console.error('❌ Eroare generală la statistici:', error);
    res.status(500).json({
      error: 'Eroare la obținerea statisticilor',
      details: error.message
    });
  }
};

//  FUNCȚIA PENTRU TOP FOTOGRAFII (cu calculare din istoric)
export const getTopFotografii = async (req, res) => {
  try {
    console.log('🏆 Cerere pentru top fotografii');

    const { limit = 10, id_locatie } = req.query;
    
    const locatieFilter = id_locatie ? 'AND f.id_locatie = ?' : '';

    const topQuery = `
      SELECT 
        f.id_fotografie,
        f.url_fotografie as url,
        f.id_utilizator,
        
        -- ✅ Calculez din istoricul_voturilor
        COALESCE(wins.wins_count, 0) as wins_count,
        COALESCE(total.total_comparisons, 0) as total_comparisons,
        
        -- Rata de succes
        CASE 
          WHEN COALESCE(total.total_comparisons, 0) > 0 
          THEN ROUND((COALESCE(wins.wins_count, 0) / total.total_comparisons) * 100, 2)
          ELSE 0 
        END as win_rate_percent,
        
        l.id_locatie,
        l.denumire_locatie as locatie,
        l.oras_localitate,
        l.judet,
        
        u.nume as autor_nume,
        u.email as autor_email
        
      FROM fotografii_locatii f
      JOIN locatii l ON l.id_locatie = f.id_locatie
      LEFT JOIN utilizatori u ON u.id_utilizator = f.id_utilizator
      
      -- Numărul de victorii
      LEFT JOIN (
        SELECT id_fotografie_castigatoare, COUNT(*) as wins_count
        FROM istoricul_voturilor 
        GROUP BY id_fotografie_castigatoare
      ) wins ON wins.id_fotografie_castigatoare = f.id_fotografie
      
      -- Numărul total de comparații
      LEFT JOIN (
        SELECT 
          id_fotografie,
          COUNT(*) as total_comparisons
        FROM (
          SELECT id_fotografie_castigatoare as id_fotografie FROM istoricul_voturilor
          UNION ALL
          SELECT id_fotografie_perdanta as id_fotografie FROM istoricul_voturilor
        ) all_comparisons
        GROUP BY id_fotografie
      ) total ON total.id_fotografie = f.id_fotografie
      
      WHERE COALESCE(total.total_comparisons, 0) >= 3  -- Minim 3 comparații
      ${locatieFilter}
      
      ORDER BY wins_count DESC, win_rate_percent DESC
      LIMIT ?
    `;

    const params = [];
    if (id_locatie) {
      params.push(id_locatie);
    }
    params.push(parseInt(limit));

    db.query(topQuery, params, (err, results) => {
      if (err) {
        console.error('❌ Eroare la obținerea top fotografii:', err);
        return res.status(500).json({
          error: 'Eroare la obținerea top fotografii'
        });
      }

      console.log(`✅ Top ${results.length} fotografii generat`);

      const topFotografii = results.map((foto, index) => ({
        pozitie: index + 1,
        id_fotografie: foto.id_fotografie,
        url: foto.url,
        wins_count: foto.wins_count,
        total_comparisons: foto.total_comparisons,
        win_rate_percent: foto.win_rate_percent,
        locatie: {
          id: foto.id_locatie,
          nume: foto.locatie,
          oras: foto.oras_localitate,
          judet: foto.judet
        },
        autor: {
          nume: foto.autor_nume || 'Anonim',
          email: foto.autor_email || null
        }
      }));

      res.json({
        success: true,
        top_fotografii: topFotografii,
        filtru: {
          id_locatie: id_locatie || null,
          limit: parseInt(limit),
          criteriu: 'numărul de victorii din istoricul_voturilor'
        }
      });
    });

  } catch (error) {
    console.error('❌ Eroare generală la top fotografii:', error);
    res.status(500).json({
      error: 'Eroare la obținerea top fotografii',
      details: error.message
    });
  }
};

//  VERSIUNEA OPTIMIZATĂ A getFotografieLuna 

export const getFotografieLuna = async (idLocatie) => {
  return new Promise((resolve, reject) => {
    try {
      console.log(`🏆 Căutare poza lunii OPTIMIZATĂ pentru locația ${idLocatie}`);
      
      // Calculează prima zi a lunii curente
      const azi = new Date();
      const primaZiLuna = new Date(azi.getFullYear(), azi.getMonth(), 1);
      const primaZiLunaStr = primaZiLuna.toISOString().split('T')[0];

      // ✅ QUERY SIMPLIFICAT - BAZAT PE DATELE DIN TABELUL fotografii_locatii
      const pozaLuniiQuery = `
        SELECT 
          f.id_fotografie,
          f.url_fotografie,
          f.id_utilizator,
          f.wins_count,
          f.total_comparisons,
          f.data_upload,
          
          -- Info utilizator
          u.nume_utilizator,
          u.email,
          
          -- ✅ STATISTICI SIMPLE DIN LUNA CURENTĂ (subquery separate)
          (
            SELECT COUNT(*) 
            FROM istoricul_voturilor iv 
            WHERE iv.id_fotografie_castigatoare = f.id_fotografie 
            AND iv.data_vot >= ?
          ) as voturi_luna_curenta,
          
          -- ✅ TOTAL COMPARAȚII DIN LUNA CURENTĂ (participări ca câștigător SAU perdant)
          (
            SELECT COUNT(*) 
            FROM istoricul_voturilor iv 
            WHERE (iv.id_fotografie_castigatoare = f.id_fotografie 
                   OR iv.id_fotografie_perdanta = f.id_fotografie)
            AND iv.data_vot >= ?
          ) as comparatii_luna_curenta,
          
          -- ✅ RATA DE SUCCES DIN COLOANELE EXISTENTE (SIMPLU)
          CASE 
            WHEN f.total_comparisons > 0 
            THEN ROUND((f.wins_count * 100.0) / f.total_comparisons, 1)
            ELSE 0
          END as rata_succes_generala

        FROM fotografii_locatii f
        LEFT JOIN utilizatori u ON u.id_utilizator = f.id_utilizator
        
        WHERE f.id_locatie = ?
          AND f.url_fotografie IS NOT NULL 
          AND f.url_fotografie != ''
        
        -- ✅ SORTARE SIMPLĂ BAZATĂ PE PERFORMANȚĂ
        ORDER BY 
          voturi_luna_curenta DESC,    -- Prioritate 1: Voturi din luna curentă
          f.wins_count DESC,           -- Prioritate 2: Total voturi generale
          rata_succes_generala DESC,   -- Prioritate 3: Rata de succes
          f.data_upload DESC           -- Prioritate 4: Cele mai noi
        
        LIMIT 1
      `;

      const params = [
        primaZiLunaStr, // Pentru voturi luna curentă
        primaZiLunaStr, // Pentru comparații luna curentă
        idLocatie       // Pentru filtrarea după locație
      ];

      console.log(`🔍 Query optimizat pentru locația ${idLocatie}, data: ${primaZiLunaStr}`);

      db.query(pozaLuniiQuery, params, (err, results) => {
        if (err) {
          console.error(`❌ Eroare query optimizat pentru locația ${idLocatie}:`, err);
          return reject(err);
        }

        if (results.length === 0) {
          console.log(`⚠️ Nu există fotografii pentru locația ${idLocatie}`);
          return resolve(null);
        }

        const poza = results[0];
        
        // ✅ CALCULEAZĂ RATA DE SUCCES PENTRU LUNA CURENTĂ
        let rataSuccesLuna = 0;
        if (poza.comparatii_luna_curenta > 0) {
          rataSuccesLuna = Math.round((poza.voturi_luna_curenta / poza.comparatii_luna_curenta) * 100 * 10) / 10;
        }

        // Determină tipul performanței
        let tipPerformanta = 'cea_mai_votata_generala';
        if (poza.voturi_luna_curenta > 0) {
          tipPerformanta = 'castigatoare_luna';
        }

        const rezultat = {
          id_fotografie: poza.id_fotografie,
          url_fotografie: poza.url_fotografie,
          fotograf: {
            id: poza.id_utilizator,
            nume: poza.nume_utilizator || 'Utilizator Anonim'
          },
          
          // Statistici luna curentă
          voturi_luna: parseInt(poza.voturi_luna_curenta) || 0,
          comparatii_luna: parseInt(poza.comparatii_luna_curenta) || 0,
          rata_succes_luna: rataSuccesLuna,
          
          // Statistici generale
          total_voturi_ever: parseInt(poza.wins_count) || 0,
          total_comparatii_ever: parseInt(poza.total_comparisons) || 0,
          rata_succes_ever: parseFloat(poza.rata_succes_generala) || 0,
          
          // Metadate
          tip: tipPerformanta,
          data_upload: poza.data_upload
        };

        console.log(`✅ Poza optimizată găsită pentru locația ${idLocatie}:`, {
          id_fotografie: rezultat.id_fotografie,
          fotograf: rezultat.fotograf.nume,
          tip_performanta: tipPerformanta,
          voturi_luna: rezultat.voturi_luna,
          total_voturi: rezultat.total_voturi_ever,
          memory_friendly: true
        });

        resolve(rezultat);
      });

    } catch (error) {
      console.error(`❌ Eroare generală la getFotografieLuna optimizată pentru ${idLocatie}:`, error);
      reject(error);
    }
  });
};

//  VERSIUNE EXTREM DE SIMPLĂ PENTRU CAZURI EXTREME
export const getFotografieLunaSimple = async (idLocatie) => {
  return new Promise((resolve, reject) => {
    try {
      console.log(`🏆 Căutare poza SIMPLĂ pentru locația ${idLocatie}`);
      
      // Doar fotografiile cu cele mai multe voturi generale
      const querySimple = `
        SELECT 
          f.id_fotografie,
          f.url_fotografie,
          f.id_utilizator,
          f.wins_count,
          f.total_comparisons,
          u.nume_utilizator
        FROM fotografii_locatii f
        LEFT JOIN utilizatori u ON u.id_utilizator = f.id_utilizator
        WHERE f.id_locatie = ?
          AND f.url_fotografie IS NOT NULL 
          AND f.url_fotografie != ''
        ORDER BY f.wins_count DESC, f.total_comparisons DESC
        LIMIT 1
      `;

      db.query(querySimple, [idLocatie], (err, results) => {
        if (err) {
          console.error(`❌ Eroare query simplu pentru locația ${idLocatie}:`, err);
          return reject(err);
        }

        if (results.length === 0) {
          console.log(`⚠️ Nu există fotografii pentru locația ${idLocatie}`);
          return resolve(null);
        }

        const poza = results[0];
        
        const rezultat = {
          id_fotografie: poza.id_fotografie,
          url_fotografie: poza.url_fotografie,
          fotograf: {
            id: poza.id_utilizator,
            nume: poza.nume_utilizator || 'Utilizator Anonim'
          },
          voturi_luna: 0, // Nu calculăm pentru versiunea simplă
          comparatii_luna: 0,
          rata_succes_luna: 0,
          total_voturi_ever: parseInt(poza.wins_count) || 0,
          total_comparatii_ever: parseInt(poza.total_comparisions) || 0,
          rata_succes_ever: poza.total_comparisons > 0 ? 
            Math.round((poza.wins_count / poza.total_comparisons) * 100 * 10) / 10 : 0,
          tip: 'cea_mai_votata_generala'
        };

        console.log(`✅ Poza simplă găsită pentru locația ${idLocatie}:`, {
          id_fotografie: rezultat.id_fotografie,
          fotograf: rezultat.fotograf.nume,
          total_voturi: rezultat.total_voturi_ever
        });

        resolve(rezultat);
      });

    } catch (error) {
      console.error(`❌ Eroare la getFotografieLunaSimple pentru ${idLocatie}:`, error);
      reject(error);
    }
  });
};
// ===== FUNCȚIE HELPER PENTRU VERIFICARE RAPIDA =====
export const testFotografieLuna = async (req, res) => {
  try {
    const { id_locatie } = req.query;
    
    if (!id_locatie) {
      return res.status(400).json({
        error: 'id_locatie este necesar pentru test'
      });
    }

    console.log(`🧪 Test getFotografieLuna pentru locația ${id_locatie}`);
    
    const rezultat = await getFotografieLuna(id_locatie);
    
    res.json({
      success: true,
      id_locatie: id_locatie,
      poza_lunii: rezultat,
      mesaj: rezultat ? 'Poza găsită cu succes' : 'Nu există poze pentru această locație'
    });
    
  } catch (error) {
    console.error('❌ Eroare la testFotografieLuna:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};





