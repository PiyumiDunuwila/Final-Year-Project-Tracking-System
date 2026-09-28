require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');

const app = express();

// FRONTEND_URL is also used for email links (welcome emails, verify links),
// so it can't double as the CORS allow-list without breaking those. CRA
// auto-increments the dev port (3000 -> 3001 -> ...) whenever the previous
// one is still occupied, so CORS accepts any localhost origin in dev instead
// of hardcoding one port.
app.use(cors({ origin: /^http:\/\/localhost:\d+$/ }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/students', require('./routes/students'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/projects', require('./routes/projects'));

app.get('/', (req, res) => {
  res.json({ message: 'AcadTrack API running! 🚀' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ AcadTrack backend running on port ${PORT}`);
});