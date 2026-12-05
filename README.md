# KriyaTrack Backend API

Layanan back-end berbasis **Node.js**, **Express**, dan **Supabase (PostgreSQL)** untuk mengelola alur Pre-Order (PO), pelacakan status dan pembayaran/pelunasan, autentikasi token, serta integrasi layanan prediksi AI.

## Pembagian Peran & Ruang Lingkup

* **Back-End (Service Ini):** Menyediakan REST API, validasi input (Joi), logika bisnis pesanan & pembayaran, pencatatan log status, autentikasi/proteksi endpoint, serta penghubung ke database Supabase dan layanan AI.
* **Fullstack / Front-End:** Mengonsumsi endpoint REST API, mengatur tampilan UI, state aplikasi, dan alur login pengguna.
* **Data Science & AI Engineer:** Mengelola pemodelan data, eksperimen algoritma, dan penyediaan endpoint layanan AI (misalnya FastAPI) sesuai kontrak payload yang disepakati.

## Struktur Proyek

```text
kriyatrack-api/
├── src/
│   ├── config/
│   │   └── supabase.js
│   ├── controllers/
│   │   ├── orderController.js
│   │   └── predictionController.js
│   ├── middlewares/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── orderRoutes.js
│   │   └── predictionRoutes.js
│   └── validations/
│       ├── orderValidation.js
│       └── predictionValidation.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Setup & Menjalankan Server

1. **Instal dependensi:**
   ```bash
   npm install
   ```

2. **Siapkan environment variable:**
   Salin `.env.example` menjadi `.env`, lalu isi nilainya:
   ```env
   PORT=3000
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   FASTAPI_URL=http://localhost:8000
   ```

3. **Jalankan server development:**
   ```bash
   npm run dev
   ```
   Base URL lokal: `http://localhost:3000`

## Format Response Standar

* **Sukses:**
  ```json
  {
    "status": "success",
    "message": "Pesan deskriptif",
    "data": {}
  }
  ```

* **Gagal Validasi / Aturan Bisnis (`400` / `401` / `404`):**
  ```json
  {
    "status": "fail",
    "message": "Alasan kegagalan"
  }
  ```

* **Kesalahan Server / Layanan Eksternal (`500` / `502` / `503`):**
  ```json
  {
    "status": "error",
    "message": "Pesan kesalahan"
  }
  ```

## Kontrak Endpoint API

### 1. Health Check

* **`GET /api/v1/health`** — Memeriksa status server dan konektivitas ke database Supabase.
  * **Response `200 OK`:**
    ```json
    {
      "status": "ok",
      "message": "KriyaTrack API & Supabase terhubung"
    }
    ```

### 2. Manajemen Pesanan PO (`Orders`)

* **`POST /api/v1/orders`** — Membuat pesanan PO baru. Sistem menghitung `total_price = quantity * unit_price` dan `remaining_amount = total_price - dp_amount`, menetapkan status awal `"DP"`, serta mencatat log awal ke `order_status_logs`.
  * **Request Body:**
    ```json
    {
      "customer_name": "Rina Wijaya",
      "contact": "081234567890",
      "product_name": "Tas Anyaman Custom",
      "custom_spec": "Ukuran medium, motif geometris cokelat",
      "quantity": 2,
      "unit_price": 150000,
      "dp_amount": 100000,
      "shipping_address": "Jl. Pahlawan No. 12, Samarinda"
    }
    ```
  * **Response `201 Created`:** Mengembalikan objek pesanan lengkap di dalam field `data`.

* **`GET /api/v1/orders`** — Mengambil daftar pesanan (diurutkan dari terbaru).
  * **Query Params opsional:**
    * `status`: `DP` | `Produksi` | `Pelunasan` | `Siap Kirim`
    * `search`: mencocokkan sebagian kata pada `customer_name`, `order_code`, atau `product_name`
  * **Contoh:** `GET /api/v1/orders?status=DP&search=Rina`

* **`GET /api/v1/orders/:id`** — Mengambil detail satu pesanan berdasarkan `id` beserta array `status_logs` dari tabel `order_status_logs`.

* **`PATCH /api/v1/orders/:id/status`** — Memperbarui status pesanan dan/atau mencatat pembayaran tambahan (`additional_payment`).
  * **Aturan Bisnis:** Transisi ke status `"Siap Kirim"` akan ditolak (`400 Bad Request`) apabila sisa pembayaran (`remaining_amount`) setelah dikurangi `additional_payment` masih lebih besar dari `0`.
  * **Request Body:**
    ```json
    {
      "status": "Siap Kirim",
      "additional_payment": 200000,
      "note": "Pelunasan diterima"
    }
    ```

### 3. Prediksi AI & Riwayat (`Predictions`)

* **`POST /api/v1/predictions/revenue`** — Mengambil data dari `historical_sales`, mengirim payload ke layanan AI (`${FASTAPI_URL}/predict/revenue`), lalu menyimpan hasilnya ke `ai_prediction_logs`.
  * **Request Body:**
    ```json
    {
      "horizon_months": 3,
      "product_category": "Tas Anyaman"
    }
    ```
  * **Payload yang dikirim Back-End ke FastAPI (`POST /predict/revenue`):**
    ```json
    {
      "horizon_months": 3,
      "product_category": "Tas Anyaman",
      "historical_data": []
    }
    ```
  * **Response `201 Created`:** Mengembalikan record log prediksi yang tersimpan di `data`.

* **`GET /api/v1/predictions/history`** — Mengambil daftar riwayat hasil prediksi terbaru dari `ai_prediction_logs` (maksimal 20 data terakhir).

## Autentikasi (JWT Supabase Auth)

Middleware `requireAuth` (`src/middlewares/authMiddleware.js`) memeriksa header:

```http
Authorization: Bearer <supabase_access_token>
```

Koordinasikan dengan tim Fullstack kapan `requireAuth` diaktifkan penuh pada route `orders` dan `predictions` setelah alur login front-end siap mengirim token.
