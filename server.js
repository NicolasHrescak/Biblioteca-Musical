const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

// Configuração do Banco
const db = mysql.createPool({
  host: 'localhost',
  user: 'root', // seu usuário do MySQL
  password: 'cNCKJf9se4HVs1^!#e9kAu?3Hg._!f@V@nWdtshuT]*jHcjq+51zaZkxvPTDX2iz0frmNu.1E@u=i~L#EaTc}cCD?221a~Gx]R)wcNCKJf9se4HVs1^!#e9kAu?3Hg._!f@V@nWdtshuT]*jHcjq+51zaZkxvPTDX2iz0frmNu.1E@u=i~L#EaTc}cCD?221a~Gx]R)w',
  database: 'musitec_bd'
});

//Listar todos os artistas e seus lançamentos
app.get('/api/artists', async (req, res) => {
  try {
    const [artists] = await db.query('SELECT * FROM artists');
    res.json(artists);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//Criar novo artista
app.post('/api/artists', async (req, res) => {
  const { name } = req.body;
  try {
    const [result] = await db.query('INSERT INTO artists (name) VALUES (?)', [name]);
    res.status(201).json({ id: result.insertId, name });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Criar um Lançamento (Single ou Álbum) 
app.post('/api/releases', async (req, res) => {
  const { artist_id, title, release_type, tracks } = req.body; 
  // tracks será um array de textos, ex: ['Música 1', 'Música 2']

  try {
    // Passo 1: Salva o Álbum ou Single na tabela 'releases'
    const [releaseResult] = await db.query(
      'INSERT INTO releases (artist_id, title, release_type) VALUES (?, ?, ?)',
      [artist_id, title, release_type]
    );

    const releaseId = releaseResult.insertId;

    // Passo 2: Se houver músicas na lista, salva todas elas na tabela 'tracks'
    if (tracks && tracks.length > 0) {
      // Prepara os dados para o MySQL salvar tudo de uma vez
      const trackValues = tracks.map(trackTitle => [releaseId, trackTitle]);
      
      await db.query(
        'INSERT INTO tracks (release_id, title) VALUES ?',
        [trackValues]
      );
    }

    res.status(201).json({ message: 'Lançamento e músicas salvos com sucesso!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//Buscar todos os lançamentos (e suas músicas) de um artista
app.get('/api/artists/:id/releases', async (req, res) => {
  const artistId = req.params.id; // Pega o ID do artista pela URL

  try {
    // 1. Busca todos os álbuns e singles desse artista
    const [releases] = await db.query(
      'SELECT * FROM releases WHERE artist_id = ? ORDER BY id DESC',
      [artistId]
    );

    // Se o artista ainda não tem lançamentos, devolve um array vazio e para por aqui
    if (releases.length === 0) {
      return res.json([]);
    }

    //Descobre os IDs de todos esses lançamentos que acabamos de buscar
    const releaseIds = releases.map(r => r.id);

    //Busca de uma vez só todas as músicas que pertencem a esses lançamentos
    const [tracks] = await db.query(
      'SELECT * FROM tracks WHERE release_id IN (?)',
      [releaseIds]
    );

    //Coloca as músicas dentro dos seus respectivos álbuns/singles
    const releasesWithTracks = releases.map(release => {
      return {
        ...release,
        tracks: tracks.filter(t => t.release_id === release.id)
      };
    });

    //Envia o pacote completo para o React
    res.json(releasesWithTracks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//Editar o nome de um artista
app.put('/api/artists/:id', async (req, res) => {
  const { name } = req.body;
  try {
    await db.query('UPDATE artists SET name = ? WHERE id = ?', [name, req.params.id]);
    res.json({ message: 'Artista atualizado com sucesso!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Excluir um Artista e toda sua discografia
app.delete('/api/artists/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM artists WHERE id = ?', [req.params.id]);
    res.json({ message: 'Artista e discografia deletados com sucesso!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rota: Excluir apenas um Lançamento específico (DELETE)
app.delete('/api/releases/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM releases WHERE id = ?', [req.params.id]);
    res.json({ message: 'Lançamento deletado com sucesso!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = 3001;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));