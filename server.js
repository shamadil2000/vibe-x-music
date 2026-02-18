const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// --- Folders ---
const uploadDir = path.join(__dirname, 'public/uploads');
const dataDir = path.join(__dirname, 'data');
const dbFile = path.join(dataDir, 'db.json');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, '[]', 'utf8');

// --- Local Songs API ---
app.get('/api/songs', (req, res) => {
    fs.readFile(dbFile, 'utf8', (err, data) => {
        try { res.json(JSON.parse(data || '[]')); } catch { res.json([]); }
    });
});

// --- Upload API ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.]/g, "_"))
});
const upload = multer({ storage: storage });

app.post('/api/upload', upload.single('audio'), (req, res) => {
    try {
        const { title, artist } = req.body;
        if (!req.file) return res.status(400).json({ error: 'No File' });

        const newSong = {
            id: Date.now(),
            title: title || 'Unknown',
            artist: artist || 'Unknown',
            type: 'local',
            src: `/uploads/${req.file.filename}`,
            cover: 'https://cdn-icons-png.flaticon.com/512/3079/3079184.png',
            dateAdded: new Date().toISOString()
        };

        const songs = JSON.parse(fs.readFileSync(dbFile, 'utf8') || '[]');
        songs.unshift(newSong);
        fs.writeFileSync(dbFile, JSON.stringify(songs, null, 2));
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, () => {
    console.log(`🚀 VIBE-X Running: http://localhost:${PORT}`);
});