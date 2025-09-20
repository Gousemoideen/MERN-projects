import express from 'express';
import session from 'express-session';
import bcrypt from 'bcrypt';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { configDotenv } from 'dotenv';

// --- DB and Model Imports ---
import { connectDB } from './config/db.js';
import { User } from './models/user.js';
import { Notes } from './models/notes.js';

const app = express();
const PORT = 3000;
const __dirname = dirname(fileURLToPath(import.meta.url));

// --- Connect to Database ---
await connectDB();

// --- Middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'))

app.use(session({
    secret: process.env.secret,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }
}));

// View Engine Setup
app.set('view engine', 'ejs');
app.set('views', join(__dirname, 'views'));

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        return next();
    }
    res.redirect('/');
};

// --- Authentication Routes ---

app.get('/', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/notes');
    }
    // Pass an empty error object initially
    res.render('auth', { error: null });
});

app.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.render('auth', { error: 'User already exists. Please login.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, password: hashedPassword });
        await newUser.save();
        
        req.session.userId = newUser._id;
        // Redirect with a flag for new users
        res.redirect('/notes?new=true');
    } catch (error) {
        console.error(error);
        res.render('auth', { error: 'Server error during registration.' });
    }
});

app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) {
            // Re-render auth page with an error message
            return res.render('auth', { error: 'Invalid credentials.' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            // Re-render auth page with an error message
            return res.render('auth', { error: 'Invalid credentials.' });
        }
        req.session.userId = user._id;
        res.redirect('/notes');
    } catch (error) {
        console.error(error);
        res.render('auth', { error: 'Server error during login.' });
    }
});

app.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.redirect('/notes');
        }
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
});

// --- Application Routes ---

app.get('/notes', isAuthenticated, async (req, res) => {
    try {
        const user = await User.findById(req.session.userId);
        const userNotes = await Notes.find({ userId: req.session.userId }).sort({ createdAt: -1 });
        const isNewUser = req.query.new === 'true';

        res.render('index', {
            user: user,
            notes: userNotes,
            isNew: isNewUser
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading notes page.");
    }
});


// --- API Routes for Notes (Unchanged from previous version) ---
// ... (The /api/notes GET, POST, DELETE routes remain the same) ...
app.get('/api/notes', isAuthenticated, async (req, res) => {
    try {
        const userNotes = await Notes.find({ userId: req.session.userId }).sort({ createdAt: -1 });
        res.json(userNotes);
        console.log(userNotes);
    } catch (error) {
        res.status(500).json({ message: "Error fetching notes." });
    }
});

app.post('/api/notes', isAuthenticated, async (req, res) => {
    try {
        const { title, content } = req.body;
        if (!title || !content) {
            return res.status(400).send('Title and content are required.');
        }
        const newNote = new Notes({
            title,
            content,
            userId: req.session.userId
        });
        await newNote.save();
        res.status(201).json(newNote);
    } catch (error) {
        res.status(500).json({ message: "Error creating note." });
    }
});

app.delete('/api/notes/:id', isAuthenticated, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await Notes.findOneAndDelete({ _id: id, userId: req.session.userId });
        if (!result) {
            return res.status(404).send('Note not found or you do not have permission to delete it.');
        }
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: "Error deleting note." });
    }
});


// --- Server Listener ---
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});