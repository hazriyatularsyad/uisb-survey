> ## ⚠️ CATATAN PRIORITAS
> **Selesaikan pekerjaan FRONTEND terlebih dahulu.**
> Bangun seluruh antarmuka (aktivasi, login, dashboard, popup pilih form, form survey, dialog sukses, dan halaman admin) memakai **data tiruan (mock)** lewat satu lapisan akses data. Integrasi **Supabase** dikerjakan setelah frontend selesai dan disetujui. Lihat bagian *Fase Pengerjaan*.

# PRD — Portal Survey Mahasiswa UISB

| | |
|---|---|
| **Versi** | 1.0 (draft) |
| **Tanggal** | 17 November 2026 |
| **Status** | Siap dikerjakan, dengan 2 pertanyaan terbuka (lihat bagian 15) |
| **Stack** | React, TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth) |

---

## 1. Ringkasan dan Tujuan

Portal tempat mahasiswa UISB mengisi survey **penilaian kampus** dan **penilaian dosen** setelah login. Jawaban disimpan di database (Supabase) dan dapat dipantau serta diekspor oleh admin.

**Metrik keberhasilan**
- Persentase mahasiswa yang menyelesaikan seluruh survey pada periode aktif.
- Tidak ada pengisian ganda untuk survey yang sama.
- Admin dapat melihat siapa yang belum mengisi dan mengekspor hasil ke CSV.

## 2. Ruang Lingkup

**Termasuk (MVP)**
- Aktivasi akun, login, dan logout mahasiswa (NIM + password).
- Popup pemilihan form setelah login.
- Survey kampus dan survey dosen, dengan pertanyaan dinamis dari database.
- Dialog sukses dan ajakan mengisi form yang belum diisi.
- Dashboard admin: impor CSV, kelola periode, kelola pertanyaan, monitoring, ekspor, reset aktivasi.

**Di luar MVP**
- Grafik dan analitik hasil survey.
- Notifikasi pengingat (email/WhatsApp).
- Halaman untuk dosen dan staff.
- Simpan draf otomatis saat mengisi.

## 3. Pengguna dan Peran

| Peran | Kemampuan |
|---|---|
| **Mahasiswa** | Aktivasi akun, login, mengisi survey kampus dan survey dosen di prodinya. |
| **Admin** | Mengelola periode, pertanyaan, impor data, memantau pengisian, mengekspor hasil, mereset aktivasi akun. |

## 4. Keputusan yang Sudah Ditetapkan

| Topik | Keputusan |
|---|---|
| Login | NIM + password yang dibuat sendiri oleh mahasiswa |
| Anonimitas | Survey **tidak anonim** (jawaban terhubung ke mahasiswa) |
| Sumber data | Mahasiswa dan dosen diimpor lewat **CSV** |
| Kewajiban | **Semua survey wajib diisi** |
| Periode | Diaktifkan/dinonaktifkan dari dashboard admin |
| Pertanyaan | Dikelola dari dashboard admin |
| Objek penilaian | **Personal dosen** (bukan mata kuliah) |
| Aturan penilai | Mahasiswa hanya menilai dosen di **prodi yang sama** |
| Database | Supabase |
| Warna | Primer `#7C3AED`, sekunder Gold, background `#EDE9FE` |

## 5. Alur Pengguna

### 5.1 Aktivasi akun (sekali)
1. Mahasiswa membuka halaman **Aktivasi Akun**.
2. Mengisi NIM + data verifikasi dari CSV (lihat pertanyaan terbuka #1), lalu membuat password.
3. Server memeriksa NIM terdaftar, belum aktif, dan data verifikasi cocok. Jika ya, akun dibuat.

### 5.2 Pengisian survey
1. Mahasiswa **login** dengan NIM + password.
2. Jika masih ada survey belum selesai, muncul **popup pilih form**: *Survey Kampus* atau *Survey Dosen*. Form yang sudah selesai ditandai "Selesai".
3. Mengisi form, lalu **submit**.
4. Muncul **alert sukses**: "Form berhasil dikirim."
5. Muncul pertanyaan: **"Isi form yang belum diisi sekarang?"**
   - *Ya, lanjut*: langsung membuka form berikutnya yang belum diisi (untuk survey dosen, dosen berikutnya).
   - *Nanti*: kembali ke dashboard.
6. Jika semua selesai, popup tidak muncul lagi; dashboard menampilkan "Semua survey selesai".

### 5.3 Definisi "selesai"
Mahasiswa dinyatakan selesai bila **survey kampus** sudah diisi **dan** semua **dosen di prodinya** sudah dinilai pada periode aktif. Popup pilih form muncul pada setiap login selama belum selesai.

## 6. Kebutuhan Fungsional

### 6.1 Mahasiswa
- **FR-1** Aktivasi akun dengan verifikasi tambahan selain NIM.
- **FR-2** Login NIM + password; logout; sesi habis diarahkan ke login.
- **FR-3** Halaman survey hanya bisa diakses setelah login.
- **FR-4** Popup pilih form dengan status tiap form (Belum/Selesai).
- **FR-5** Survey dosen menampilkan daftar dosen di prodi mahasiswa, status tiap dosen, dan progres ("5 dari 12").
- **FR-6** Form dibangun dinamis dari pertanyaan aktif periode aktif. Tipe pertanyaan: skala 1–5 dan teks.
- **FR-7** Validasi di klien (React Hook Form + Zod) dan di server. Pertanyaan wajib harus terjawab.
- **FR-8** Tombol submit dinonaktifkan saat proses kirim; pengiriman ganda ditolak.
- **FR-9** Dialog sukses dan ajakan mengisi form berikutnya (alur 5.2).
- **FR-10** Form tidak bisa dibuka jika tidak ada periode aktif.

### 6.2 Admin
- **FR-11** Impor CSV `mahasiswa.csv` dan `dosen.csv`, dengan pratinjau dan laporan baris gagal sebelum disimpan.
- **FR-12** Aktifkan/nonaktifkan periode (hanya satu periode aktif).
- **FR-13** Editor pertanyaan per jenis survey: tambah, ubah, urutkan, nonaktifkan.
- **FR-14** Monitoring: daftar mahasiswa yang belum selesai, filter per prodi.
- **FR-15** Ekspor hasil survey ke CSV.
- **FR-16** Reset aktivasi akun mahasiswa (pengganti "lupa password").

### Format CSV

`mahasiswa.csv`
```
nim,nama,prodi,verifikasi
2301001,Nama Mahasiswa,Sistem Informasi,<data verifikasi>
```

`dosen.csv` (dosen yang mengajar di dua prodi muncul dua baris)
```
nama,prodi
Nama Dosen,Sistem Informasi
```

Nama prodi di CSV harus cocok dengan tabel `prodi`. Pratinjau impor harus menandai prodi yang tidak dikenali dan menormalkan spasi berlebih.

## 7. Kebutuhan Non-Fungsional

- **Keamanan:** akses data dibatasi lewat Row Level Security (RLS) di Supabase, bukan hanya di frontend. Pembatasan percobaan login/aktivasi. HTTPS wajib.
- **Responsif:** desain mobile-first; mayoritas mahasiswa membuka lewat HP.
- **Aksesibilitas:** popup dapat dioperasikan dengan keyboard, fokus benar, tombol tutup jelas.
- **Performa:** ringan saat banyak mahasiswa mengisi bersamaan menjelang tenggat.
- **Konsistensi data:** satu submit survey disimpan dalam satu transaksi.

## 8. Desain UI

### Palet warna

| Peran | Warna |
|---|---|
| Primer | `#7C3AED` |
| Sekunder | Gold, usulan `#D4AF37` (ganti jika kampus punya kode resmi) |
| Background | `#EDE9FE` |
| Teks gelap | `#1F1235` (usulan) |

```ts
// tailwind.config.ts
extend: {
  colors: {
    primary: { DEFAULT: "#7C3AED" },
    gold: { DEFAULT: "#D4AF37" },
    surface: "#EDE9FE",
    ink: "#1F1235",
  },
}
```

**Catatan kontras:** teks putih di atas `#7C3AED` terbaca baik untuk tombol utama. Gold di atas `#EDE9FE` kontrasnya rendah jika dipakai sebagai teks; gunakan gold untuk aksen (garis, badge, ikon, tombol sekunder) dan beri teks gelap di atas tombol gold.

### Komponen utama
`FormPickerModal`, `SurveyForm`, `QuestionField` (skala/teks), `SuccessDialog`, `ProgressCard`, `LecturerList`.

## 9. Arsitektur dan Struktur Proyek

```
app/ (atau src/pages)
  aktivasi/
  login/
  dashboard/
  survey/kampus/
  survey/dosen/[lecturerId]/
  admin/ periode/ pertanyaan/ impor/ monitoring/
components/
lib/
  api/
    types.ts       // interface SurveyApi (kontrak data)
    mock.ts        // implementasi data tiruan (Fase 1)
    supabase.ts    // implementasi Supabase (Fase 2)
  schemas.ts       // Zod, dibuat dinamis dari daftar pertanyaan
```

**Aturan penting untuk Fase 1:** seluruh komponen hanya memanggil `lib/api` lewat interface yang sama. Ketika Supabase siap, cukup mengganti implementasi `mock.ts` dengan `supabase.ts` tanpa mengubah komponen UI.

## 10. Model Data (Supabase / PostgreSQL)

```sql
create table prodi (
  id uuid primary key default gen_random_uuid(),
  nama text unique not null
);

create table periods (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  is_active boolean not null default false
);
create unique index one_active_period on periods (is_active) where is_active;

create table students (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id),   -- null sampai diaktivasi
  nim text unique not null,
  nama text not null,
  prodi_id uuid not null references prodi(id),
  verifikasi_hash text,                                  -- hash data verifikasi dari CSV
  activated_at timestamptz
);

create table lecturers (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  aktif boolean not null default true
);

create table lecturer_prodi (
  period_id uuid references periods(id),
  lecturer_id uuid references lecturers(id),
  prodi_id uuid references prodi(id),
  primary key (period_id, lecturer_id, prodi_id)
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references periods(id),
  form_type text not null check (form_type in ('kampus','dosen')),
  teks text not null,
  tipe text not null check (tipe in ('skala','teks')),
  wajib boolean not null default true,
  urutan int not null,
  aktif boolean not null default true
);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id),
  period_id uuid not null references periods(id),
  form_type text not null check (form_type in ('kampus','dosen')),
  lecturer_id uuid references lecturers(id),             -- null untuk survey kampus
  submitted_at timestamptz not null default now(),
  check (
    (form_type = 'kampus' and lecturer_id is null) or
    (form_type = 'dosen'  and lecturer_id is not null)
  ),
  unique nulls not distinct (student_id, period_id, form_type, lecturer_id)
);

create table answers (
  submission_id uuid references submissions(id) on delete cascade,
  question_id uuid references questions(id),
  nilai smallint check (nilai between 1 and 5),
  teks text,
  primary key (submission_id, question_id)
);

create table admins (
  user_id uuid primary key references auth.users(id)
);
```

**Catatan desain**
- `unique nulls not distinct` (PostgreSQL 15+) mencegah survey kampus terkirim dua kali; tanpa itu nilai `null` pada `lecturer_id` dianggap berbeda-beda.
- **Pertanyaan terikat ke periode.** Kunci pengeditan pertanyaan begitu periode memiliki jawaban pertama; jika perlu perubahan, nonaktifkan pertanyaan lama dan buat yang baru, agar makna data lama tidak berubah.
- `lecturer_prodi` many-to-many dan per periode, karena satu dosen bisa mengajar di beberapa prodi dan daftar dosen bisa berubah tiap semester.

### 10.1 Keamanan (RLS dan fungsi server)

| Tabel | Aturan |
|---|---|
| `students` | Mahasiswa hanya membaca barisnya sendiri; admin membaca semua. |
| `questions`, `periods`, `prodi` | Pengguna terautentikasi boleh membaca; hanya admin yang menulis. |
| `lecturer_prodi`, `lecturers` | Mahasiswa hanya membaca dosen di prodinya pada periode aktif. |
| `submissions`, `answers` | Mahasiswa hanya membaca miliknya sendiri. **Tidak ada policy insert langsung**; penyimpanan hanya lewat fungsi `submit_survey`. |
| Semua tabel | Admin diidentifikasi lewat tabel `admins`. |

**Fungsi `submit_survey` (security definer, satu transaksi)**
Memeriksa berurutan: pengguna adalah mahasiswa → ada periode aktif → untuk survey dosen, dosen terdaftar di prodi mahasiswa pada periode itu → semua pertanyaan wajib yang aktif sudah terjawab dan milik periode serta jenis form yang benar → simpan `submissions` dan `answers`. Pelanggaran constraint unik dikembalikan sebagai pesan "form ini sudah diisi".

```sql
create function submit_survey(p_form_type text, p_lecturer_id uuid, p_answers jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_student students;
  v_period periods;
  v_sub uuid;
begin
  select * into v_student from students where auth_user_id = auth.uid();
  if not found then raise exception 'bukan mahasiswa'; end if;

  select * into v_period from periods where is_active;
  if not found then raise exception 'tidak ada periode aktif'; end if;

  if p_form_type = 'dosen' and not exists (
    select 1 from lecturer_prodi lp
    where lp.period_id = v_period.id
      and lp.lecturer_id = p_lecturer_id
      and lp.prodi_id = v_student.prodi_id
  ) then raise exception 'dosen tidak ada di prodi Anda'; end if;

  -- TODO: validasi semua pertanyaan wajib terjawab dan milik periode/jenis form ini

  insert into submissions (student_id, period_id, form_type, lecturer_id)
  values (v_student.id, v_period.id, p_form_type, p_lecturer_id)
  returning id into v_sub;

  insert into answers (submission_id, question_id, nilai, teks)
  select v_sub, (a->>'question_id')::uuid, (a->>'nilai')::smallint, a->>'teks'
  from jsonb_array_elements(p_answers) a;

  return v_sub;
end $$;
```

### 10.2 Autentikasi dengan Supabase Auth
- Supabase Auth membutuhkan email, jadi dibuat **email sintetis dari NIM** (misalnya `nim@mhs.uisb.ac.id`). Email ini bukan kotak surat sungguhan, sehingga **reset password lewat email tidak tersedia**; gunakan reset aktivasi oleh admin (FR-16).
- **Aktivasi** dijalankan lewat Edge Function (service role): memverifikasi NIM + data verifikasi, lalu membuat pengguna Auth dan mengisi `auth_user_id`.
- Terapkan pembatasan percobaan pada endpoint aktivasi untuk mencegah tebakan data verifikasi.

## 11. Kasus Tepi

- Tab ditutup di tengah pengisian: jawaban hilang (simpan draf adalah di luar MVP); beri peringatan sebelum menutup halaman.
- Klik submit dua kali atau dua tab terbuka: dicegah oleh constraint unik dan tombol nonaktif.
- Sesi habis saat mengisi: minta login ulang tanpa menghapus isian di layar.
- Prodi mahasiswa tidak memiliki dosen terdaftar: tampilkan pesan jelas, jangan blokir survey kampus.
- Periode dinonaktifkan saat mahasiswa sedang mengisi: kirim ditolak dengan pesan yang jelas.
- Admin mengimpor ulang CSV: gunakan upsert berdasarkan NIM agar tidak menduplikasi data.

## 12. Fase Pengerjaan

### Fase 1 — Frontend (PRIORITAS UTAMA)
Dikerjakan penuh dengan data tiruan lewat `lib/api/mock.ts`.
1. Setup proyek, Tailwind, token warna, layout dasar.
2. Halaman aktivasi dan login.
3. Dashboard mahasiswa dengan progres.
4. `FormPickerModal`.
5. Survey kampus dan survey dosen (form dinamis, validasi, daftar dosen).
6. `SuccessDialog` dan alur "isi form berikutnya".
7. Halaman admin: periode, editor pertanyaan, antarmuka impor CSV, monitoring.
8. Uji tampilan di HP dan desktop; persetujuan desain.

**Selesai Fase 1 bila:** seluruh alur 5.1 dan 5.2 dapat dijalankan dari awal sampai akhir dengan data tiruan.

### Fase 2 — Backend Supabase
1. Buat proyek Supabase, jalankan skema bagian 10.
2. Terapkan RLS dan fungsi `submit_survey`.
3. Edge Function aktivasi akun.
4. Implementasi `lib/api/supabase.ts` menggantikan mock.
5. Impor CSV sungguhan.

### Fase 3 — Integrasi dan Uji
- Uji keamanan: coba mengirim penilaian untuk dosen prodi lain, mengirim ganda, dan mengakses data mahasiswa lain.
- Uji beban ringan dan uji di HP asli.

### Fase 4 — Rilis
- Deploy dan subdomain.
- Impor data periode pertama, aktifkan periode, umumkan ke mahasiswa.

## 13. Kriteria Penerimaan

- Mahasiswa tanpa login tidak bisa membuka halaman survey.
- Setelah login, popup hanya menampilkan form yang belum selesai.
- Mahasiswa hanya melihat dan dapat menilai dosen di prodinya.
- Satu mahasiswa tidak bisa mengirim form yang sama dua kali untuk periode dan dosen yang sama.
- Setelah submit, data muncul di database dan dialog ajakan form berikutnya tampil.
- Perubahan pertanyaan di admin langsung tampil di form tanpa deploy ulang.
- Hanya satu periode yang dapat aktif dalam satu waktu.
- Admin dapat melihat mahasiswa yang belum selesai dan mengekspor hasil.

## 14. Risiko

| Risiko | Mitigasi |
|---|---|
| Orang lain mengaktivasi akun atas NIM mahasiswa | Verifikasi tambahan + pembatasan percobaan |
| Mahasiswa asal mengisi karena terlalu banyak dosen | Batasi pertanyaan dosen (sekitar 8–10 skala + 1 komentar opsional) |
| Data CSV tidak konsisten (nama prodi berbeda penulisan) | Pratinjau impor dan normalisasi |
| Perubahan pertanyaan merusak makna data lama | Kunci pertanyaan setelah ada jawaban |
| Lonjakan akses di hari tenggat | Halaman ringan, uji beban sebelum rilis |

## 15. Pertanyaan Terbuka

1. **Data verifikasi aktivasi:** apakah memakai tanggal lahir dari CSV atau kode aktivasi yang dibagikan kampus?
jawaban: data yang import melalui csv ke dashboard admin sudah lansung aktif
2. **Dosen mata kuliah umum** (agama, bahasa, dan sejenisnya) yang mengajar lintas prodi: dinilai oleh semua mahasiswa, atau tidak termasuk survey?
jawaban: dosen mata kuliah umum dinilai semua mahasiswa

Layanan Akademik & Pengajaran 	100% Stacked Bar

Sarana & Prasarana		Horizontal Bar		

Layanan Administrasi & Tata Usaha		Lollipop / Bullet		

Sistem Informasi (SIAKAD / E-Learning)			Line (tren)		

Layanan Perpustakaan		Grouped Bar	Y

Layanan Keuangan & Pembayaran UKT 	Donut	

Kemahasiswaan, Karir & Konseling		Radar

	aspek Layanan Kampus
	Layanan Akademik & Pengajaran
	Kotak Saran & Keluhan Umum
  Sarana & Prasarana
	Layanan Administrasi & Tata Usaha
	Sistem Informasi (SIAKAD / E-Learning)
	Layanan Perpustakaan
	Layanan Keuangan & Pembayaran UKT
	Kemahasiswaan, Karir & Konseling

oke sekarang saya mau minta buatkan halaman grafik dari hasil survey yang hasilnya bersifat publik url