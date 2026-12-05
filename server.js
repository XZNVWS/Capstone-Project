require('dotenv').config();
const express = require('express');
const cors = require('cors');
const supabase = require('./src/config/supabase');
const orderRoutes = require('./src/routes/orderRoutes');
const predictionRoutes = require('./src/routes/predictionRoutes');
// const { requireAuth } = require('./src/middlewares/authMiddleware');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/v1/health', async (req, res) => {
  const { error } = await supabase.from('orders').select('id').limit(1);

  if (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Koneksi Supabase gagal',
      detail: error.message
    });
  }

  return res.json({
    status: 'ok',
    message: 'KriyaTrack API & Supabase terhubung'
  });
});

// Aktifkan requireAuth di tengah jika token auth sudah mulai digunakan tim fullstack:
// app.use('/api/v1/orders', requireAuth, orderRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/predictions', predictionRoutes);

app.use((req, res) => {
  return res.status(404).json({
    status: 'fail',
    message: 'Endpoint tidak ditemukan'
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  return res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan internal pada server'
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server aktif di http://localhost:${PORT}`);
});