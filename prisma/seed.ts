// command: prisma-seed-initial-data
import dotenv from 'dotenv';
import { prisma } from '../server/lib/prisma.js';

dotenv.config({ path: '.env.local' });
dotenv.config();
import { auth } from '../server/lib/auth.js';
import { ensureProdi, upsertLecturer, upsertStudentWithAuth } from '../server/lib/helpers.js';

async function main() {
  // 1. Seed Admin User via Better Auth
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD || 'password123';
  const existingAdmin = await prisma.user.findUnique({ where: { username: 'admin' } });
  if (!existingAdmin) {
    const res = await auth.api.signUpEmail({
      body: {
        email: 'admin@uisb.ac.id',
        password: adminPassword,
        name: 'Administrator UISB',
        username: 'admin',
      },
    });
    await prisma.user.update({
      where: { id: res.user.id },
      data: { role: 'admin' },
    });
  }

  // 2. Seed Prodi
  await ensureProdi('Sistem Informasi');
  await ensureProdi('Informatika');

  // 3. Seed Periods
  let activePeriod = await prisma.period.findFirst({ where: { isActive: true } });
  if (!activePeriod) {
    activePeriod = await prisma.period.create({
      data: { nama: 'Semester Ganjil 2026/2027', isActive: true },
    });
    await prisma.period.create({
      data: { nama: 'Semester Genap 2025/2026', isActive: false },
    });
  }

  // 4. Seed Questions if empty for active period
  const existingQuestionsCount = await prisma.question.count({ where: { periodId: activePeriod.id } });
  if (existingQuestionsCount === 0) {
    const kampusAspects = [
      {
        kategori: 'Ruang Perkuliahan',
        targetRoles: ['dosen', 'mahasiswa'],
        items: [
          'Ruang kelas bersih, nyaman, dan tertata rapi untuk kegiatan perkuliahan.',
          'Pencahayaan serta sirkulasi udara/AC di ruang kelas berfungsi dengan baik.',
          'Kapasitas ruang kelas serta ketersediaan meja dan kursi memadai.',
        ],
      },
      {
        kategori: 'Sarana Pembelajaran',
        targetRoles: ['dosen', 'mahasiswa'],
        items: [
          'Perangkat pendukung kelas (proyektor, layar, dan papan tulis) tersedia lengkap.',
          'Sistem pengeras suara (audio) dan kelistrikan di kelas berfungsi dengan baik.',
          'Kesiapan media pembelajaran di kelas mendukung penyampaian materi perkuliahan.',
        ],
      },
      {
        kategori: 'Ruang Kerja & Layanan',
        targetRoles: ['dosen', 'tendik'],
        items: [
          'Ruang kerja dosen dan tendik nyaman, tenang, serta tertata rapi.',
          'Peralatan kerja (komputer, printer, meja, kursi) memadai untuk operasional harian.',
          'Fasilitas ruang layanan dan konsultasi memudahkan interaksi dengan mahasiswa.',
        ],
      },
      {
        kategori: 'Laboratorium & Perpustakaan',
        targetRoles: ['dosen', 'mahasiswa'],
        items: [
          'Peralatan laboratorium lengkap, mutakhir, dan sesuai kebutuhan praktikum.',
          'Koleksi buku cetak, jurnal ilmiah, dan referensi digital (e-library) relevan dan mudah diakses.',
          'Kenyamanan ruang baca perpustakaan serta pelayanan petugas membantu kegiatan riset dan belajar.',
        ],
      },
      {
        kategori: 'Jaringan Internet (Wi-Fi)',
        targetRoles: ['mahasiswa', 'dosen', 'tendik'],
        items: [
          'Koneksi internet/Wi-Fi kampus memiliki kecepatan yang memadai untuk aktivitas akademik.',
          'Sinyal Wi-Fi kampus stabil dan menjangkau seluruh area perkuliahan maupun ruang kerja.',
          'Kemudahan akses dan keandalan jaringan kampus saat jam sibuk perkuliahan.',
        ],
      },
      {
        kategori: 'Sistem Informasi & LMS',
        targetRoles: ['mahasiswa', 'dosen', 'tendik'],
        items: [
          'Portal SIAKAD mudah digunakan dan membantu kelancaran administrasi akademik.',
          'Platform pembelajaran daring (LMS/E-Learning) stabil saat diakses untuk materi, tugas, dan ujian.',
          'Kecepatan respon serta keakuratan data pada sistem informasi kampus memuaskan.',
        ],
      },
      {
        kategori: 'Fasilitas Ibadah',
        targetRoles: ['mahasiswa', 'dosen', 'tendik'],
        items: [
          'Mushalla/masjid kampus bersih, nyaman, dan sejuk untuk beribadah.',
          'Tempat wudhu dan fasilitas sanitasi di area ibadah memadai serta terawat dengan baik.',
          'Ketersediaan perlengkapan ibadah (mukena, sajadah, Al-Qur’an) terjaga kebersihannya.',
        ],
      },
      {
        kategori: 'Sanitasi & Kebersihan',
        targetRoles: ['mahasiswa', 'dosen', 'tendik'],
        items: [
          'Toilet kampus selalu dalam kondisi bersih, tidak berbau, dan higienis.',
          'Ketersediaan air bersih dan perlengkapan sanitasi di toilet terjamin.',
          'Kebersihan koridor, taman, dan area umum lingkungan kampus terjaga sepanjang hari.',
        ],
      },
      {
        kategori: 'Area Parkir & Keamanan',
        targetRoles: ['mahasiswa', 'dosen', 'tendik'],
        items: [
          'Lahan parkir tertata rapi dan memiliki kapasitas memadai untuk kendaraan sivitas akademika.',
          'Keamanan area parkir dan lingkungan kampus (petugas keamanan/CCTV) berjalan dengan baik.',
          'Akses keluar-masuk area parkir aman, tertib, dan nyaman dilalui.',
        ],
      },
      {
        kategori: 'Aksesibilitas & Pemeliharaan',
        targetRoles: ['mahasiswa', 'dosen', 'tendik'],
        items: [
          'Fasilitas kampus aman, mudah diakses, serta ramah bagi penyandang disabilitas.',
          'Keluhan kerusakan sarana prasarana ditangani dengan cepat oleh petugas terkait.',
          'Pemeliharaan rutin gedung, fasilitas umum, dan perlengkapan kampus dilakukan secara berkala.',
        ],
      },
    ];

    let urutan = 1;
    const kampusData = kampusAspects.flatMap((aspect) =>
      aspect.items.map((teks) => ({
        periodId: activePeriod.id,
        formType: 'kampus',
        kategori: aspect.kategori,
        targetRoles: aspect.targetRoles,
        teks,
        tipe: 'skala',
        wajib: true,
        urutan: urutan++,
        aktif: true,
      }))
    );

    await prisma.question.createMany({
      data: [
        ...kampusData,
        { periodId: activePeriod.id, formType: 'dosen', teks: 'Dosen hadir tepat waktu dan memenuhi jumlah pertemuan perkuliahan.', tipe: 'skala', wajib: true, urutan: 1, aktif: true },
        { periodId: activePeriod.id, formType: 'dosen', teks: 'Materi kuliah disampaikan dengan jelas dan mudah dipahami.', tipe: 'skala', wajib: true, urutan: 2, aktif: true },
        { periodId: activePeriod.id, formType: 'dosen', teks: 'Dosen memberikan kesempatan bertanya dan berdiskusi secara terbuka.', tipe: 'skala', wajib: true, urutan: 3, aktif: true },
        { periodId: activePeriod.id, formType: 'dosen', teks: 'Tugas dan ujian yang diberikan relevan dengan materi yang diajarkan.', tipe: 'skala', wajib: true, urutan: 4, aktif: true },
        { periodId: activePeriod.id, formType: 'dosen', teks: 'Dosen memberikan umpan balik (feedback) atau evaluasi terhadap tugas.', tipe: 'skala', wajib: true, urutan: 5, aktif: true },
        { periodId: activePeriod.id, formType: 'dosen', teks: 'Kesan dan pesan atau saran konstruktif untuk dosen pengampu:', tipe: 'teks', wajib: true, urutan: 6, aktif: true },
      ],
    });
  }

  // 5. Seed Lecturers
  await upsertLecturer('Dr. H. Mulyadi, M.Ag (Pendidikan Agama)', 'MKU');
  await upsertLecturer('Sri Rahayu, M.Pd (Bahasa Indonesia)', 'MKU');
  await upsertLecturer('Bambang Sudarsono, M.Kom (Basis Data)', 'Sistem Informasi');
  await upsertLecturer('Indah Permata, M.Kom (Analisis Proses Bisnis)', 'Sistem Informasi');
  await upsertLecturer('Hendro Wijaya, Ph.D (Kecerdasan Buatan)', 'Informatika');

  // 6. Seed Demo Students (default password: password123 untuk demo cepat)
  await upsertStudentWithAuth({ nim: '2301001', nama: 'Ahmad Fauzi', prodiNama: 'Sistem Informasi' });
  await upsertStudentWithAuth({ nim: '2301002', nama: 'Siti Nurhaliza', prodiNama: 'Sistem Informasi' });
  await upsertStudentWithAuth({ nim: '2302001', nama: 'Budi Santoso', prodiNama: 'Informatika' });

  // 7. Seed Demo Dosen & Tendik
  for (const staff of [
    { username: 'dosen1', email: 'dosen1@uisb.ac.id', name: 'Dr. Hendra Wijaya (Dosen)', role: 'dosen' },
    { username: 'tendik1', email: 'tendik1@uisb.ac.id', name: 'Rina Marlina (Tendik)', role: 'tendik' },
  ]) {
    const existingStaff = await prisma.user.findUnique({ where: { username: staff.username } });
    if (!existingStaff) {
      const res = await auth.api.signUpEmail({
        body: {
          email: staff.email,
          password: 'password123',
          name: staff.name,
          username: staff.username,
        },
      });
      await prisma.user.update({
        where: { id: res.user.id },
        data: { role: staff.role },
      });
    }
  }

  console.log('Seed data UISB Survey berhasil dijalankan.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
