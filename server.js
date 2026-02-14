const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const supabase = require('./supabaseClient');
const authMiddleware = require('./middleware/authMiddleware');

const app = express();

app.use(cors({
  origin: "*"
}));

app.use(express.json());

/* REGISTER */
app.post('/register', async (req, res) => {
  const { email, password } = req.body;

  const hashed = await bcrypt.hash(password, 10);

  const { data, error } = await supabase
    .from('users')
    .insert([{ email, password: hashed }]);

  if (error) return res.status(400).json(error);

  res.json({ message: "User registered" });
});

/* LOGIN */
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (!user) return res.status(404).json({ message: "User not found" });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(400).json({ message: "Wrong password" });

  const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

  res.json({ token });
});

/* CREATE NOTE */
app.post('/notes', authMiddleware, async (req, res) => {
    const { title } = req.body;
  
    const { data, error } = await supabase
      .from('notes')
      .insert([{ title, user_id: req.user.id }])
      .select();
  
    if (error) return res.status(400).json(error);
  
    res.json(data);
  });
  
  

/* GET NOTES */
app.get('/notes', authMiddleware, async (req, res) => {
  const { data } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', req.user.id);

  res.json(data);
});

/* DELETE NOTE */
app.delete('/notes/:id', authMiddleware, async (req, res) => {
  await supabase
    .from('notes')
    .delete()
    .eq('id', req.params.id);

  res.json({ message: "Deleted" });
});


/* UPDATE NOTE */
app.put('/notes/:id', authMiddleware, async (req, res) => {
  const { title } = req.body;

  const { data, error } = await supabase
    .from('notes')
    .update({ title })
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
    .select();

  if (error) return res.status(400).json(error);

  res.json(data);
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
