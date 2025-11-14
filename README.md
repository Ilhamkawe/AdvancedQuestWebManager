# Quest Web Manager

Web interface untuk mengelola quest AdvancedQuestSystem menggunakan Express.js dan MySQL.

## Fitur

- ✅ View semua quest dari database
- ✅ Create quest baru
- ✅ Edit quest yang sudah ada
- ✅ Delete quest
- ✅ Enable/Disable quest
- ✅ Search quest
- ✅ Quest statistics
- ✅ JSON helper untuk Objectives dan Rewards

## Instalasi

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` ke `.env`:
```bash
copy .env.example .env
```

3. Edit `.env` dengan konfigurasi database Anda:
```
DB_HOST=49.128.184.34
DB_PORT=3406
DB_USER=u143_8Iv5ZNvRLS
DB_PASSWORD=uh14Qyd.I.pP@Frog^yLy7kR
DB_NAME=s143_db_unturned
PORT=3000
```

## Menjalankan

### Development mode (dengan auto-reload):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

Server akan berjalan di `http://localhost:3000`

## API Endpoints

### GET `/api/quests`
Mendapatkan semua quest

### GET `/api/quests/:id`
Mendapatkan quest berdasarkan ID

### POST `/api/quests`
Membuat quest baru

### PUT `/api/quests/:id`
Update quest

### DELETE `/api/quests/:id`
Delete quest

### PATCH `/api/quests/:id/toggle`
Toggle enabled status quest

### GET `/api/stats`
Mendapatkan statistics quest

## Struktur Database

Quest disimpan di tabel `quests` dengan struktur:
- `Id` - Quest ID (Primary Key)
- `DisplayName` - Nama quest
- `Type` - Tipe quest (0=Repeatable, 1=Daily, 2=Weekly, 3=Monthly)
- `Description` - Deskripsi quest
- `Reward` - Text reward
- `CooldownMinutes` - Cooldown dalam menit
- `MaxCompletionsPerWindow` - Max completions per window
- `Enabled` - Status enabled/disabled
- `Objectives` - JSON array objectives
- `Rewards` - JSON array rewards
- `OrderIndex` - Urutan tampil
- `Tags` - JSON array tags

## Catatan

- Pastikan database sudah memiliki tabel `quests` (akan dibuat otomatis oleh AdvancedQuestSystem)
- Pastikan connection string di `.env` sudah benar
- Web interface menggunakan vanilla JavaScript (tidak perlu framework)

