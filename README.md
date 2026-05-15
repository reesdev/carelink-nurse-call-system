# CareLink - Hospital Critical Alert and Nurse Call System

Sistem manajemen terintegrasi alarm darurat medis (Nurse Call) berbasis full-stack. Proyek ini memodelkan sistem komunikasi kritis rumah sakit yang terhubung langsung dengan registri perangkat fisik, alur eskalasi otomatis, audit logs (timeline aktivitas), serta file serah-terima (handover evidence).

Proyek ini dirancang sebagai portofolio berskala enterprise yang merefleksikan arsitektur mission-critical 24/7 di lingkungan medis.

---

## Tech Stack dan Arsitektur

Sistem ini menggunakan arsitektur decoupled full-stack yang terbagi menjadi dua subsistem utama:

### 1. Backend (Spring Boot 3.2.5)
* **Core Framework**: Java 17, Spring Boot 3.2.5, Spring Web, Spring Security
* **Data Access**: Spring Data JPA, Hibernate, PostgreSQL
* **Caching Layer**: Spring Cache (terintegrasi dengan Redis untuk optimasi master data)
* **Message Broker**: RabbitMQ (Spring AMQP) untuk publikasi event alaram kritis ke gateway eksternal
* **Security dan Auth**: Stateless JWT (JSON Web Tokens) dengan Role-Based Access Control (RBAC)
* **Dokumentasi API**: Swagger / OpenAPI 3
* **Monitoring**: Spring Boot Actuator (Health, Info, Metrics)
* **Testing**: JUnit 5, Mockito, Spring Boot Test (menggunakan H2 Database In-Memory profile)

### 2. Frontend (React 18 and Vite)
* **Framework**: React.js 18, Vite (Fast Bundler)
* **Styling**: Tailwind CSS & Custom CSS Vanilla (bertema Dark Mode dengan Glassmorphism)
* **Real-time Audio Alert**: Web Audio API (sintesis frekuensi audio dinamis tanpa ketergantungan file .mp3 eksternal)
* **State Management dan Fetch**: React Hooks (State, Effects, Refs) & Native Fetch API

---

## Entity Relationship Diagram (ERD)

Berikut adalah diagram hubungan entitas (ERD) sistem CareLink yang digambarkan menggunakan notasi Crow's Foot via Mermaid.js (didukung langsung oleh renderer Markdown GitHub/GitLab):

```mermaid
erDiagram
    users {
        bigint id PK
        varchar username
        varchar password
        varchar role
    }
    rooms {
        bigint id PK
        varchar name
        varchar location
        timestamp created_at
        timestamp updated_at
    }
    call_types {
        bigint id PK
        varchar name
        integer priority
        varchar color
        timestamp created_at
        timestamp updated_at
    }
    devices {
        bigint id PK
        varchar code
        varchar name
        varchar type
        varchar ip_address
        varchar integration_channel
        boolean active
        bigint room_id FK
    }
    nurse_calls {
        bigint id PK
        bigint room_id FK
        bigint call_type_id FK
        bigint source_device_id FK
        varchar status
        boolean is_emergency
        varchar notes
        varchar assigned_to
        timestamp acknowledged_at
        timestamp resolved_at
        timestamp created_at
        timestamp updated_at
    }
    call_events {
        bigint id PK
        bigint call_id FK
        varchar status
        varchar event_type
        varchar actor
        varchar detail
        timestamp created_at
    }
    evidence_files {
        bigint id PK
        bigint call_id FK
        varchar file_path
        varchar original_file_name
        bigint file_size
        varchar content_type
        varchar uploaded_by
        timestamp created_at
    }

    rooms ||--o{ devices : "memiliki perangkat"
    rooms ||--o{ nurse_calls : "memiliki panggilan"
    call_types ||--o{ nurse_calls : "mengategorikan"
    devices ||--o{ nurse_calls : "memicu"
    nurse_calls ||--o{ call_events : "diaudit oleh"
    nurse_calls ||--o{ evidence_files : "melampirkan bukti"
```

### Penjelasan Relasi Database:
1. **rooms ke devices (One-to-Many)**: Satu ruangan dapat memiliki banyak perangkat IoT medis (misal: tombol samping ranjang, sensor detak jantung, tombol toilet), tetapi satu perangkat secara opsional terikat pada satu ruangan spesifik.
2. **rooms ke nurse_calls (One-to-Many)**: Setiap alaram masuk wajib terasosiasi dengan satu ruangan asal alaram dipicu.
3. **call_types ke nurse_calls (One-to-Many)**: Kategori alaram (Normal Call, Toilet Call, Emergency Call) memetakan prioritas respon dan skema warna visual pada antrean dashboard.
4. **devices ke nurse_calls (One-to-Many, Optional)**: Panggilan alaram dapat dipicu secara manual oleh pasien via tombol fisik (`source_device_id` tercatat) atau dibuat manual oleh admin/staf melalui panel simulasi.
5. **nurse_calls ke call_events (One-to-Many)**: Setiap perubahan status panggilan alaram merekam log jejak audit untuk mendokumentasikan waktu penanganan secara presisi.
6. **nurse_calls ke evidence_files (One-to-Many)**: Penanganan panggilan alaram dapat melampirkan berkas fisik (dokumen handover, foto kondisi) sebagai bukti otentik penyelesaian tugas.

---

## Fitur Utama Sistem

* **Otentikasi Staf Medis (RBAC)**: Login dengan otentikasi JWT yang memiliki 4 peran otorisasi berbeda:
  * `ADMIN`: Akses penuh pengelolaan master data (Kamar, Kategori Panggilan, Perangkat) dan eskalasi.
  * `NURSE`: Akses penanganan alaram dasar, pembaruan status, dan upload bukti.
  * `TECHNICIAN`: Otoritas perbaikan perangkat fisik.
  * `MANAGER`: Otoritas pemantauan log eskalasi dan analisis operasional.
* **Siklus Hidup Alaram Kritis**:
  ```text
  WAITING (Menunggu) -> ACKNOWLEDGED (Diterima) -> IN_PROGRESS (Ditangani) -> RESOLVED (Selesai)
  WAITING (Menunggu) -> ACKNOWLEDGED (Diterima) -> IN_PROGRESS (Ditangani) -> ESCALATED (Eskalasi) -> RESOLVED (Selesai)
  ```
* **Real-time Sound Warning**: Fitur suara dinamis yang berbunyi ketika alaram baru masuk. Sistem membedakan nada sirene ganda (untuk keadaan darurat kritis) dan nada bip tunggal (panggilan normal).
* **Audit Timeline Log**: Pelacakan setiap aksi penanganan pasien secara real-time yang tersimpan di database sebagai jejak audit operasional medis.
* **Upload Bukti Handover**: Staf medis dapat mengunggah file bukti penanganan langsung ke sistem sebagai dokumen resmi serah-terima tugas.
* **Eskalasi Otomatis (Scan Overdue)**: Kemampuan memindai alaram yang tidak tertangani lebih dari 5 menit untuk secara otomatis dinaikkan ke level kritis (Escalated).
* **Manajemen Perangkat Fisik**: Pendaftaran perangkat IoT (Call Point Bedside, Tombol Toilet, Paging Gateway) dengan pemetaan IP Address dan kamar pasien.

---

## Struktur Proyek

```text
├── 01-hospital-critical-alert-backend/  # Subsistem Backend
│   ├── src/main/java/com/hospital/nursecall/
│   │   ├── config/                      # Cache, Security, RabbitMQ, DataSeeder
│   │   ├── controller/                  # REST Controllers (Auth, Call, Device, Room)
│   │   ├── dto/                         # Data Transfer Objects
│   │   ├── entity/                      # Entity Database JPA (Call, Room, Device, User)
│   │   ├── repository/                  # Spring Data Repositories
│   │   └── service/                     # Logika Bisnis & Mesin Eskalasi
│   ├── src/main/resources/              # Konfigurasi YML & SQL
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── mvnw.cmd                         # Maven Wrapper
│
└── frontend-nursecall/                  # Subsistem Frontend
    ├── src/
    │   ├── components/
    │   │   ├── Login.jsx                # Portal Autentikasi Staf
    │   │   ├── Dashboard.jsx            # Panel Monitoring Aktif & Real-time Alarm
    │   │   ├── CreateCall.jsx           # Panel Simulasi Pemicu Alaram (Terintegrasi Alat)
    │   │   ├── History.jsx              # Arsip Riwayat & Audit Log Timeline
    │   │   └── AdminPanel.jsx           # Master Data Kamar, Kategori, & Device
    │   ├── App.jsx                      # Router & State Coordinator
    │   ├── index.css                    # Tema Desain Glassmorphic & Animasi
    │   └── main.jsx
    ├── index.html                       # Base Template (Outfit & Inter fonts)
    ├── tailwind.config.js
    └── package.json
```

---

## Akun Default untuk Pengujian

| Username | Password | Role | Otoritas Utama |
|---|---|---|---|
| `admin` | `123` | `ADMIN` | Akses penuh, Master Data, Eskalasi |
| `nurse` | `123` | `NURSE` | Penanganan panggilan & Upload Bukti |
| `technician` | `123` | `TECHNICIAN` | Monitoring Perangkat Hardware |
| `manager` | `123` | `MANAGER` | Analisis Log & Peninjauan Operasional |

---

## Langkah Menjalankan Aplikasi Secara Lokal

### Prasyarat:
* Node.js v18+ dan npm
* Java JDK 17
* PostgreSQL, Redis, dan RabbitMQ (bisa menggunakan Docker)

### 1. Menjalankan Backend (Port 5001)

Salin konfigurasi environment:
```bash
cd 01-hospital-critical-alert-backend
cp .env.example .env
```

**Opsi A: Menggunakan Docker Compose (Direkomendasikan)**
Jalankan semua layanan (Database, Caching, Broker, dan API) sekaligus:
```bash
docker compose up -d --build
```

**Opsi B: Menjalankan Langsung via Maven**
Pastikan Postgres, Redis, dan RabbitMQ lokal Anda menyala, kemudian jalankan:
```bash
.\mvnw.cmd spring-boot:run
```

* **Swagger API Docs**: `http://localhost:5001/swagger-ui/index.html`
* **Actuator Health Check**: `http://localhost:5001/actuator/health`

### 2. Menjalankan Frontend (Port 5173)

Buka direktori frontend, lakukan instalasi modul, dan jalankan server pengembangan:
```bash
cd ../frontend-nursecall
npm install
npm run dev
```

Buka browser Anda dan akses **`http://localhost:5173`**.

---

## Integrasi API Endpoint Utama

### Autentikasi
* `POST /auth/login` - Menerima token JWT & informasi Role.

### Manajemen Data dan Panggilan
* `GET /calls` - Mengambil alaram aktif yang diurutkan berdasarkan tingkat urgensi tertinggi.
* `POST /calls` - Mengirimkan alaram baru ke sistem (bisa disimulasikan dari menu Simulasi Panggilan).
* `PATCH /calls/{id}/status` - Memperbarui siklus alaram (ACKNOWLEDGED, IN_PROGRESS, RESOLVED).
* `GET /calls/{id}/events` - Memuat audit log peristiwa untuk ditampilkan dalam timeline vertikal.
* `POST /calls/{id}/evidence` - Mengunggah file laporan/foto serah terima kasus.

---

## Menjalankan Unit dan Integration Test

Untuk memverifikasi integrasi logika bisnis backend dan database in-memory H2:
```bash
cd 01-hospital-critical-alert-backend
.\mvnw.cmd test
```
*(Saat ini verifikasi pengujian mencakup verifikasi state machine alaram, repositori relasional, dan validasi fungsional servis).*
