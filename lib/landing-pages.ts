/**
 * Isi halaman landing SEO (area & topik). Setiap halaman punya teks sendiri — bukan salinan dengan nama kota diganti.
 * Dirender oleh components/landing-page.tsx; rutenya ada di app/<path>/page.tsx.
 *
 * Aturan isi: hanya fakta yang benar (gudang di Tangerang, ready stock, sablon per warna per sisi, harga grosir
 * bertingkat, kirim seluruh Indonesia, retur sesuai /kebijakan-pengembalian). Tanpa janji waktu kirim/ongkir pasti,
 * tanpa nama klien, tanpa rating.
 *
 * Token yang diganti saat render: {moq} = minimum order terkecil, {sablon} = teks harga sablon,
 * {alamat} = alamat gudang dari Admin, {mulai} = harga termurah di katalog.
 */
import { landingPagesKota } from '@/lib/landing-pages-kota';

export type LandingBlock = { h2: string; paras: string[]; list?: string[] };
export type LandingPageData = {
  path: string;
  /** <title> lengkap (absolute, sudah termasuk nama brand) */
  title: string;
  description: string;
  /** label breadcrumb & nama di schema */
  crumb: string;
  kicker: string;
  h1: [string, string];
  lead: string;
  checks: string[];
  blocks: LandingBlock[];
  /** produk yang ditampilkan: 'all' = campuran tiap kategori, 'murah' = termurah, atau nama kategori */
  products: 'all' | 'murah' | 'Spunbond' | 'Paperbag' | 'Coolerbag';
  productsTitle: string;
  faqTitle: string;
  faq: [string, string][];
  related: { href: string; label: string }[];
  cta: { title: string; text: string };
  service: { name: string; type: string; areaServed?: string[] };
};

const AREA_TITLE = (kota: string) => `Goodie Bag ${kota} – Custom Sablon Logo & Ready Stock | Bagus-Bagus`;

export const landingPages: LandingPageData[] = [
  {
    path: '/goodie-bag-jakarta',
    title: AREA_TITLE('Jakarta'),
    description: 'Goodie bag custom untuk kantor, seminar, sekolah, dan UMKM di Jakarta. Tas spunbond, paperbag, coolerbag ready stock, sablon logo, dikirim dari gudang kami di Tangerang.',
    crumb: 'Goodie bag Jakarta',
    kicker: 'Melayani Jakarta Barat, Pusat, Selatan, Utara & Timur',
    h1: ['Goodie bag custom', 'Jakarta.'],
    lead: 'Tas spunbond, paperbag, dan coolerbag ready stock dengan sablon logo untuk kantor, seminar, sekolah, dan usaha di Jakarta. Barang dikirim dari gudang kami di Tangerang, tetangga terdekat Jakarta Barat.',
    checks: ['Ready stock, bisa langsung dipesan', 'Sablon logo {sablon}', 'Harga grosir makin murah per jumlah', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Goodie bag untuk kebutuhan kantor dan event di Jakarta',
        paras: [
          'Di Jakarta, goodie bag paling sering dipesan untuk acara kantor: rapat kerja, peluncuran produk, pelatihan karyawan, sampai family gathering. Kantor di kawasan Sudirman, Thamrin, Kuningan, dan SCBD biasanya butuh tas yang rapi untuk tamu dan peserta, sementara perusahaan di kawasan industri Pulogadung atau Cakung lebih sering memesan dalam jumlah besar untuk karyawan.',
          'Selain kantor, permintaan juga datang dari panitia seminar di hotel dan gedung pertemuan, sekolah yang menyiapkan perlengkapan siswa baru atau wisuda, kampus, komunitas, serta pelaku UMKM yang butuh tas belanja bermerek untuk toko dan bazar. Untuk semua kebutuhan itu, kamu bisa memilih tas spunbond yang ekonomis, paperbag yang terlihat premium, atau coolerbag untuk produk makanan dan minuman.',
        ],
      },
      {
        h2: 'Tas belanja pengganti kantong plastik',
        paras: [
          'Sejak Peraturan Gubernur DKI Jakarta Nomor 142 Tahun 2019, pusat perbelanjaan, toko swalayan, dan pasar rakyat di Jakarta wajib memakai kantong belanja ramah lingkungan. Tas spunbond dengan logo toko adalah pilihan yang ekonomis: kuat, bisa dipakai ulang, dan membuat merek kamu terlihat setiap kali tas dipakai.',
        ],
      },
      {
        h2: 'Area Jakarta yang kami layani',
        paras: [
          'Kami menerima pesanan dari seluruh wilayah DKI Jakarta. Beberapa area yang sering memesan antara lain Jakarta Barat (Kalideres, Cengkareng, Kembangan, Kebon Jeruk, Grogol Petamburan, Palmerah), Jakarta Pusat (Tanah Abang, Menteng, Gambir, Kemayoran), Jakarta Selatan (Kebayoran Baru, Setiabudi, Mampang Prapatan, Pasar Minggu, Cilandak), Jakarta Utara (Penjaringan, Kelapa Gading, Tanjung Priok, Pademangan), dan Jakarta Timur (Pulogadung, Cakung, Duren Sawit, Jatinegara).',
        ],
      },
      {
        h2: 'Cara pengiriman dari Tangerang ke Jakarta',
        paras: [
          'Semua pesanan disiapkan dan dikirim dari gudang kami di {alamat}. Karena Tangerang bersebelahan dengan Jakarta Barat, Jakarta termasuk tujuan yang dekat. Ongkir dihitung otomatis di halaman checkout sesuai alamat tujuan dan berat paket, jadi kamu bisa melihat biayanya sebelum membayar.',
          'Untuk pesanan dalam jumlah besar atau yang dikejar tanggal acara, kabari kami lewat WhatsApp sejak awal. Tim kami akan membantu memilih cara kirim yang paling cocok dan memberi estimasi berdasarkan stok dan antrean sablon saat itu.',
        ],
      },
      {
        h2: 'Tips memesan goodie bag untuk acara di Jakarta',
        paras: ['Supaya anggaran dan jadwal aman, perhatikan beberapa hal berikut sebelum memesan:'],
        list: [
          'Tentukan jumlah peserta plus cadangan sekitar 5–10% untuk tamu tambahan.',
          'Pilih ukuran yang muat isi acara, misalnya map, buku catatan, atau kotak snack. Ukuran tiap produk tertera di halaman produk.',
          'Sederhanakan logo menjadi 1–2 warna di satu sisi bila anggaran terbatas; biaya sablon dihitung per warna per sisi.',
          'Kirim file logo dalam format vektor atau PNG resolusi tinggi agar hasil sablon tajam.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Pilihan goodie bag ready stock untuk Jakarta',
    faqTitle: 'Tanya jawab goodie bag Jakarta',
    faq: [
      ['Apakah bisa kirim goodie bag ke seluruh wilayah Jakarta?', 'Bisa. Kami mengirim ke Jakarta Barat, Pusat, Selatan, Utara, dan Timur lewat kurir. Ongkir dihitung otomatis di checkout sesuai alamat dan berat paket.'],
      ['Gudangnya di mana, bisa diambil sendiri?', 'Gudang kami ada di {alamat}. Untuk pengambilan langsung, hubungi kami lewat WhatsApp dulu supaya barang bisa disiapkan.'],
      ['Berapa minimum order goodie bag untuk kantor?', 'Minimum order mulai {moq} pcs per desain. Semakin banyak jumlahnya, harga per pcs mengikuti harga grosir yang tertera di halaman produk.'],
      ['Berapa biaya sablon logo perusahaan?', 'Sablon logo {sablon}. Contoh: logo 2 warna di satu sisi dikenakan dua kali biaya per warna, ditambah harga tasnya. Harga akhir dikonfirmasi tim sesuai area sablon dan jumlah pesanan.'],
      ['Jenis tas apa yang cocok untuk seminar di hotel?', 'Tas spunbond dengan sablon logo paling sering dipilih karena ringan dan ekonomis. Kalau ingin kesan lebih eksklusif, paperbag bisa jadi alternatif. Tim kami bisa bantu memilih ukuran yang muat isi seminar kit kamu.'],
    ],
    related: [
      { href: '/supplier-goodie-bag-tangerang', label: 'Supplier goodie bag Tangerang' },
      { href: '/tas-seminar-kit', label: 'Tas seminar kit untuk kantor & event' },
      { href: '/blog/goodie-bag-seminar-acara-kantor', label: 'Goodie bag untuk seminar & acara kantor' },
      { href: '/blog/tips-order-goodie-bag-deadline-event', label: 'Tips order goodie bag untuk deadline event' },
      { href: '/custom', label: 'Custom logo & ukuran' },
    ],
    cta: { title: 'Butuh goodie bag untuk acara di Jakarta?', text: 'Kirim jumlah, jenis tas, tanggal acara, dan logo kamu lewat WhatsApp. Tim kami hitungkan harga dan bantu atur pengirimannya.' },
    service: { name: 'Goodie bag custom Jakarta', type: 'Supplier goodie bag custom & ready stock', areaServed: ['Jakarta Barat', 'Jakarta Pusat', 'Jakarta Selatan', 'Jakarta Utara', 'Jakarta Timur'] },
  },
  {
    path: '/goodie-bag-tangerang-selatan',
    title: AREA_TITLE('Tangerang Selatan'),
    description: 'Goodie bag custom di Tangerang Selatan: BSD, Serpong, Bintaro, Pamulang, Ciputat. Tas spunbond, paperbag, coolerbag ready stock + sablon logo, dikirim dari Tangerang.',
    crumb: 'Goodie bag Tangerang Selatan',
    kicker: 'BSD · Serpong · Bintaro · Pamulang · Ciputat',
    h1: ['Goodie bag custom', 'Tangerang Selatan.'],
    lead: 'Goodie bag untuk sekolah, kampus, kantor, dan event di BSD, Serpong, Bintaro, Pamulang, dan Ciputat. Pilih tas spunbond, paperbag, atau coolerbag ready stock, lalu tambahkan sablon logo kamu.',
    checks: ['Masih satu wilayah Tangerang Raya', 'Ready stock berbagai warna & motif', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Kebutuhan goodie bag di Tangerang Selatan',
        paras: [
          'Tangerang Selatan dikenal dengan banyak sekolah, kampus, perumahan, dan kawasan bisnis yang terus tumbuh. Karena itu kebutuhan goodie bag di sini cukup beragam: tas untuk perlengkapan siswa baru dan wisuda sekolah, souvenir acara kampus, perlengkapan pelatihan dan rapat kantor di kawasan BSD dan Bintaro, sampai tas belanja untuk toko, kafe, dan UMKM di sekitar perumahan.',
          'Pameran, bazar, dan event komunitas yang rutin digelar di kawasan BSD dan Serpong juga sering memakai goodie bag sebagai tas peserta atau tas promosi. Untuk acara seperti ini, tas spunbond dengan sablon logo satu warna biasanya paling efisien, sedangkan paperbag cocok untuk tenant yang ingin tampilan lebih rapi.',
        ],
      },
      {
        h2: 'Kecamatan yang kami layani',
        paras: [
          'Kami melayani seluruh kecamatan di Tangerang Selatan: Serpong (termasuk kawasan BSD), Serpong Utara, Pondok Aren (termasuk Bintaro), Pamulang, Ciputat, Ciputat Timur, dan Setu. Pesanan dari Kota Tangerang dan Kabupaten Tangerang dilayani lewat halaman supplier goodie bag Tangerang kami.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Tangsel',
        paras: [
          'Barang dikirim dari gudang kami di {alamat}. Karena masih berada di wilayah Tangerang Raya, jarak ke Tangerang Selatan relatif dekat sehingga ongkir ke area ini umumnya lebih ringan dibanding pengiriman ke luar kota. Biaya pastinya dihitung otomatis di checkout sesuai alamat dan berat paket.',
          'Kalau pesanan kamu terkait tanggal acara sekolah atau kampus, sampaikan tanggalnya di awal. Tim kami akan mengecek stok dan antrean sablon, lalu memberi estimasi yang realistis sebelum kamu membayar.',
        ],
      },
      {
        h2: 'Memilih tas untuk sekolah dan kampus',
        paras: ['Untuk acara pendidikan, beberapa pertimbangan ini biasanya membantu:'],
        list: [
          'Wisuda dan perpisahan: pilih warna yang senada dengan warna sekolah, lalu sablon logo sekolah satu warna.',
          'Siswa atau mahasiswa baru: pilih ukuran yang muat buku dan alat tulis, dengan bahan yang cukup kuat untuk dipakai berulang.',
          'Seminar kampus: tas spunbond ukuran sedang biasanya cukup untuk map, notes, dan snack.',
          'Gunakan cadangan jumlah untuk panitia dan tamu undangan.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Tangerang Selatan',
    faqTitle: 'Tanya jawab goodie bag Tangerang Selatan',
    faq: [
      ['Apakah bisa kirim ke BSD, Serpong, Bintaro, Pamulang, dan Ciputat?', 'Bisa. Semua kecamatan di Tangerang Selatan kami layani lewat kurir dari gudang kami di Tangerang. Ongkir dihitung otomatis di checkout.'],
      ['Bisa pesan goodie bag untuk wisuda sekolah dengan logo sekolah?', 'Bisa. Pilih tas ready stock, lalu kirim logo sekolah untuk disablon. Biaya sablon {sablon}.'],
      ['Berapa minimum order per desain?', 'Minimum order mulai {moq} pcs per desain. Detail MOQ dan harga grosir tertera di setiap halaman produk.'],
      ['Kalau barang yang datang rusak atau kurang bagaimana?', 'Laporkan paling lambat 3 × 24 jam setelah barang diterima lewat WhatsApp, lengkap dengan nomor pesanan, foto, dan video unboxing. Ketentuan lengkapnya ada di halaman kebijakan pengembalian.'],
    ],
    related: [
      { href: '/supplier-goodie-bag-tangerang', label: 'Supplier goodie bag Tangerang' },
      { href: '/blog/goodie-bag-acara-sekolah-wisuda-tangerang', label: 'Goodie bag untuk acara sekolah & wisuda' },
      { href: '/blog/tas-spunbond-murah-tangerang', label: 'Tas spunbond murah di Tangerang' },
      { href: '/blog/ide-isi-goodie-bag', label: 'Ide isi goodie bag' },
      { href: '/kebijakan-pengembalian', label: 'Kebijakan pengembalian' },
    ],
    cta: { title: 'Pesan goodie bag untuk Tangsel?', text: 'Ceritakan acaranya, jumlah peserta, dan logo yang mau disablon. Kami bantu pilihkan tas dan hitung harganya.' },
    service: { name: 'Goodie bag custom Tangerang Selatan', type: 'Supplier goodie bag custom & ready stock', areaServed: ['Tangerang Selatan', 'Serpong', 'BSD', 'Bintaro', 'Pamulang', 'Ciputat'] },
  },
  {
    path: '/goodie-bag-bekasi',
    title: AREA_TITLE('Bekasi'),
    description: 'Goodie bag custom untuk perusahaan, kawasan industri Cikarang, sekolah, dan UMKM di Bekasi. Spunbond, paperbag, coolerbag ready stock dengan sablon logo dan harga grosir.',
    crumb: 'Goodie bag Bekasi',
    kicker: 'Kota & Kabupaten Bekasi · Cikarang',
    h1: ['Goodie bag custom', 'Bekasi.'],
    lead: 'Goodie bag untuk perusahaan dan pabrik di kawasan industri, sekolah, serta UMKM di Kota dan Kabupaten Bekasi. Pesan jumlah besar dengan harga grosir dan sablon logo perusahaan.',
    checks: ['Cocok untuk pesanan jumlah besar', 'Harga grosir bertingkat', 'Sablon logo {sablon}', 'Kirim lewat kurir dari Tangerang'],
    blocks: [
      {
        h2: 'Goodie bag untuk perusahaan dan kawasan industri',
        paras: [
          'Bekasi punya banyak kawasan industri, terutama di sekitar Cikarang dan Cibitung. Perusahaan di kawasan ini sering membutuhkan goodie bag dalam jumlah besar untuk family gathering, peringatan hari jadi perusahaan, kegiatan K3, pembagian bingkisan hari raya, atau perlengkapan pelatihan karyawan baru.',
          'Untuk pesanan seperti ini, yang paling penting adalah konsistensi: warna, ukuran, dan hasil sablon harus seragam dari tas pertama sampai terakhir. Karena itu kami menyarankan memilih satu model ready stock yang stoknya cukup, lalu menyablon logo perusahaan dengan jumlah warna yang efisien.',
        ],
      },
      {
        h2: 'Sekolah, kampus, dan UMKM di Bekasi',
        paras: [
          'Selain perusahaan, kami juga melayani sekolah dan kampus di Bekasi untuk kebutuhan wisuda, MPLS, lomba, dan seminar. Pelaku UMKM seperti toko pakaian, toko kue, dan usaha frozen food bisa memakai paperbag atau coolerbag bermerek supaya produknya terlihat lebih profesional dan mudah diingat pembeli.',
        ],
      },
      {
        h2: 'Wilayah Bekasi yang kami layani',
        paras: [
          'Kami mengirim ke Kota Bekasi (Bekasi Barat, Bekasi Timur, Bekasi Selatan, Bekasi Utara, Medan Satria, Rawalumbu, Jatiasih, Jatisampurna, Pondok Gede, Pondok Melati, Mustika Jaya, Bantargebang) dan Kabupaten Bekasi (Cikarang Barat, Cikarang Utara, Cikarang Selatan, Tambun Selatan, Tambun Utara, Cibitung, Setu, Babelan, Tarumajaya).',
        ],
      },
      {
        h2: 'Pengiriman dari Tangerang ke Bekasi',
        paras: [
          'Pesanan disiapkan di gudang kami di {alamat} lalu dikirim lewat kurir ke alamat kantor, pabrik, atau sekolah kamu di Bekasi. Ongkir dihitung otomatis di checkout sesuai alamat dan berat. Untuk pesanan besar yang beratnya signifikan, hubungi kami lewat WhatsApp agar bisa dibandingkan pilihan pengiriman yang paling efisien.',
          'Kalau pesanan harus tiba sebelum tanggal acara tertentu, sampaikan sejak awal supaya stok dan antrean sablon bisa dicek terlebih dahulu.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Bekasi',
    faqTitle: 'Tanya jawab goodie bag Bekasi',
    faq: [
      ['Bisa kirim ke kawasan industri di Cikarang dan Cibitung?', 'Bisa. Kami mengirim lewat kurir ke alamat kantor atau pabrik di Kota dan Kabupaten Bekasi, termasuk Cikarang dan Cibitung. Ongkir dihitung sesuai alamat dan berat paket.'],
      ['Apakah ada harga khusus untuk pesanan ribuan pcs?', 'Harga per pcs mengikuti harga grosir bertingkat yang tertera di halaman produk: makin banyak jumlahnya, makin murah per pcs. Untuk jumlah sangat besar, hubungi kami untuk penawaran.'],
      ['Berapa biaya sablon logo perusahaan?', 'Sablon logo {sablon}. Total biaya sablon per tas = harga per warna × jumlah warna × jumlah sisi.'],
      ['Tas apa yang cocok untuk bingkisan karyawan?', 'Tas spunbond ukuran sedang sampai besar cocok untuk bingkisan sembako atau perlengkapan kerja. Untuk bingkisan makanan dingin, gunakan coolerbag.'],
      ['Berapa minimum ordernya?', 'Minimum order mulai {moq} pcs per desain, sesuai yang tertera di halaman produk.'],
    ],
    related: [
      { href: '/goodie-bag-murah', label: 'Goodie bag murah untuk jumlah besar' },
      { href: '/blog/cara-hemat-pesan-goodie-bag-grosir', label: 'Cara hemat pesan goodie bag grosir' },
      { href: '/blog/coolerbag-custom-catering-frozen-food', label: 'Coolerbag custom untuk katering & frozen food' },
      { href: '/kategori/spunbond', label: 'Tas spunbond custom' },
      { href: '/supplier-goodie-bag-tangerang', label: 'Supplier goodie bag Tangerang' },
    ],
    cta: { title: 'Butuh goodie bag untuk perusahaan di Bekasi?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo perusahaan lewat WhatsApp. Kami hitungkan harga grosir dan opsi pengirimannya.' },
    service: { name: 'Goodie bag custom Bekasi', type: 'Supplier goodie bag custom & ready stock', areaServed: ['Kota Bekasi', 'Kabupaten Bekasi', 'Cikarang', 'Cibitung', 'Tambun'] },
  },
  {
    path: '/goodie-bag-depok',
    title: AREA_TITLE('Depok'),
    description: 'Goodie bag custom di Depok untuk kampus, sekolah, organisasi, dan UMKM. Tas spunbond, paperbag, coolerbag ready stock dengan sablon logo, dikirim dari gudang di Tangerang.',
    crumb: 'Goodie bag Depok',
    kicker: 'Margonda · Beji · Cimanggis · Sawangan · Cinere',
    h1: ['Goodie bag custom', 'Depok.'],
    lead: 'Goodie bag untuk kegiatan kampus, sekolah, organisasi, dan usaha di Depok. Ready stock spunbond, paperbag, dan coolerbag, bisa ditambah sablon logo dengan harga per warna per sisi yang jelas.',
    checks: ['Pas untuk acara kampus & organisasi', 'Ready stock banyak motif', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Goodie bag untuk kampus dan organisasi mahasiswa',
        paras: [
          'Depok adalah salah satu kota pelajar terbesar di sekitar Jakarta. Kawasan Margonda dan Beji dipenuhi kampus, kos mahasiswa, dan tempat usaha. Panitia kegiatan mahasiswa sering membutuhkan goodie bag untuk penerimaan mahasiswa baru, seminar nasional, lomba, pameran, dan wisuda.',
          'Anggaran panitia biasanya terbatas, jadi pilihan yang paling sering diambil adalah tas spunbond ready stock dengan sablon logo satu warna di satu sisi. Cara ini menekan biaya tanpa mengurangi kesan acara. Kalau acaranya membutuhkan kesan lebih formal, misalnya seminar dengan pembicara tamu, paperbag bisa menjadi pilihan.',
        ],
      },
      {
        h2: 'Sekolah, perumahan, dan UMKM',
        paras: [
          'Di luar kampus, sekolah-sekolah di Depok memesan goodie bag untuk wisuda, perpisahan, dan perlengkapan siswa baru. Komunitas perumahan memakainya untuk acara warga dan lomba, sedangkan UMKM kuliner dan toko di Depok memakai paperbag dan coolerbag sebagai kemasan bermerek untuk pelanggan.',
        ],
      },
      {
        h2: 'Kecamatan di Depok yang kami layani',
        paras: [
          'Kami melayani seluruh kecamatan di Kota Depok: Beji, Pancoran Mas, Sukmajaya, Cimanggis, Tapos, Cilodong, Sawangan, Bojongsari, Cipayung, Cinere, dan Limo.',
        ],
      },
      {
        h2: 'Pengiriman dari Tangerang ke Depok',
        paras: [
          'Pesanan dikemas di gudang kami di {alamat} lalu dikirim lewat kurir ke alamat kampus, sekolah, atau rumah kamu di Depok. Ongkir dihitung otomatis saat checkout sesuai alamat dan berat paket, sehingga panitia bisa memasukkannya ke anggaran sejak awal.',
          'Tips untuk panitia: pesan lebih awal dari tanggal acara dan siapkan file logo final sebelum memesan, karena revisi desain di menit terakhir adalah penyebab paling umum pesanan tertunda.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Depok',
    faqTitle: 'Tanya jawab goodie bag Depok',
    faq: [
      ['Bisa pesan goodie bag untuk acara kampus dengan anggaran terbatas?', 'Bisa. Pilih tas spunbond ready stock dan sablon logo 1 warna di 1 sisi untuk menekan biaya. Biaya sablon {sablon}.'],
      ['Apakah bisa kirim ke Margonda dan sekitar kampus?', 'Bisa. Kami mengirim ke seluruh kecamatan di Depok lewat kurir. Ongkir dihitung otomatis di checkout.'],
      ['Berapa minimum ordernya?', 'Minimum order mulai {moq} pcs per desain. Cocok untuk panitia acara skala kecil sampai besar.'],
      ['File logo seperti apa yang perlu dikirim?', 'Sebaiknya format vektor (AI, PDF, SVG) atau PNG resolusi tinggi dengan latar transparan. Panduan lengkapnya ada di artikel cara menyiapkan file desain sablon.'],
    ],
    related: [
      { href: '/blog/cara-menyiapkan-file-desain-sablon', label: 'Cara menyiapkan file desain sablon' },
      { href: '/blog/sablon-1-warna-vs-banyak-warna', label: 'Sablon 1 warna vs banyak warna' },
      { href: '/blog/goodie-bag-acara-sekolah-wisuda-tangerang', label: 'Goodie bag untuk acara sekolah & wisuda' },
      { href: '/goodie-bag-murah', label: 'Goodie bag murah' },
      { href: '/custom', label: 'Custom logo & ukuran' },
    ],
    cta: { title: 'Panitia acara di Depok?', text: 'Kirim jumlah peserta, tanggal acara, dan logo kamu lewat WhatsApp. Kami bantu cari pilihan tas yang pas dengan anggaran.' },
    service: { name: 'Goodie bag custom Depok', type: 'Supplier goodie bag custom & ready stock', areaServed: ['Depok', 'Beji', 'Cimanggis', 'Sawangan', 'Cinere'] },
  },
  {
    path: '/goodie-bag-bogor',
    title: AREA_TITLE('Bogor'),
    description: 'Goodie bag custom untuk Kota dan Kabupaten Bogor: event kantor di Puncak dan Sentul, sekolah, pesantren, dan UMKM oleh-oleh. Spunbond, paperbag, coolerbag + sablon logo.',
    crumb: 'Goodie bag Bogor',
    kicker: 'Kota Bogor · Cibinong · Sentul · Puncak',
    h1: ['Goodie bag custom', 'Bogor.'],
    lead: 'Goodie bag untuk event dan outing kantor di Puncak dan Sentul, sekolah dan pesantren, serta usaha oleh-oleh dan kuliner di Bogor. Ready stock spunbond, paperbag, dan coolerbag dengan sablon logo.',
    checks: ['Pas untuk outing & acara di luar kota', 'Paperbag untuk oleh-oleh', 'Sablon logo {sablon}', 'Kirim lewat kurir dari Tangerang'],
    blocks: [
      {
        h2: 'Goodie bag untuk outing, retreat, dan acara kantor',
        paras: [
          'Kawasan Puncak, Sentul, dan sekitarnya menjadi tujuan favorit perusahaan di Jabodetabek untuk outing, rapat kerja, dan retreat. Banyak penyelenggara acara memesan goodie bag untuk peserta, misalnya berisi kaos, botol minum, dan jadwal acara, supaya perlengkapan peserta rapi dan seragam sejak keberangkatan.',
          'Kalau goodie bag akan dibagikan di lokasi acara di Bogor, pastikan alamat pengiriman (vila, hotel, atau kantor panitia) dan nama penerima sudah jelas, serta beri jeda waktu yang cukup sebelum hari acara.',
        ],
      },
      {
        h2: 'Oleh-oleh, kuliner, dan UMKM Bogor',
        paras: [
          'Bogor terkenal dengan usaha oleh-oleh dan kulinernya. Untuk usaha seperti ini, paperbag bermerek membuat produk terlihat layak dijadikan buah tangan, sedangkan coolerbag membantu menjaga produk dingin seperti frozen food, minuman, atau kue tertentu selama dibawa pulang pembeli.',
          'Sekolah dan pesantren di Bogor juga memesan goodie bag untuk wisuda, haflah, dan perlengkapan santri atau siswa baru.',
          'Kota Bogor juga termasuk kota pertama yang melarang kantong plastik di toko modern lewat Peraturan Wali Kota Bogor Nomor 61 Tahun 2018. Tas spunbond dengan logo toko adalah pengganti yang ekonomis dan bisa dipakai ulang oleh pembeli.',
        ],
      },
      {
        h2: 'Wilayah Bogor yang kami layani',
        paras: [
          'Kami mengirim ke Kota Bogor (Bogor Tengah, Bogor Utara, Bogor Selatan, Bogor Timur, Bogor Barat, Tanah Sareal) dan Kabupaten Bogor, termasuk Cibinong, Sentul dan Babakan Madang, Citeureup, Gunung Putri, Cileungsi, Bojonggede, Parung, Ciawi, Megamendung, dan Cisarua.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Bogor',
        paras: [
          'Semua pesanan dikirim dari gudang kami di {alamat} lewat kurir. Ongkir dihitung otomatis di checkout sesuai alamat dan berat paket. Untuk pengiriman ke lokasi acara seperti vila atau hotel, sebutkan nama dan nomor penerima yang bisa dihubungi agar paket tidak tertahan.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Bogor',
    faqTitle: 'Tanya jawab goodie bag Bogor',
    faq: [
      ['Bisa kirim goodie bag langsung ke lokasi acara di Puncak atau Sentul?', 'Bisa, selama alamatnya terjangkau kurir. Cantumkan nama dan nomor penerima di lokasi agar paket mudah diterima. Ongkir dihitung sesuai alamat dan berat paket.'],
      ['Tas apa yang cocok untuk usaha oleh-oleh?', 'Paperbag dengan logo toko cocok untuk oleh-oleh kering dan kue. Untuk produk yang harus tetap dingin, gunakan coolerbag.'],
      ['Berapa biaya sablon logo?', 'Sablon logo {sablon}. Harga akhir dikonfirmasi tim sesuai area sablon, jenis tas, dan jumlah pesanan.'],
      ['Berapa minimum order?', 'Minimum order mulai {moq} pcs per desain, sesuai yang tertera di halaman produk.'],
    ],
    related: [
      { href: '/kategori/paperbag', label: 'Paperbag custom' },
      { href: '/kategori/coolerbag', label: 'Coolerbag custom' },
      { href: '/blog/paperbag-custom-untuk-umkm', label: 'Paperbag custom untuk UMKM' },
      { href: '/blog/paperbag-hampers-natal-tahun-baru-lebaran', label: 'Paperbag untuk hampers' },
      { href: '/tas-seminar-kit', label: 'Tas seminar kit' },
    ],
    cta: { title: 'Pesan goodie bag untuk Bogor?', text: 'Kirim jumlah, jenis tas, alamat lokasi, dan logo kamu lewat WhatsApp. Kami bantu hitung harga dan atur pengirimannya.' },
    service: { name: 'Goodie bag custom Bogor', type: 'Supplier goodie bag custom & ready stock', areaServed: ['Kota Bogor', 'Kabupaten Bogor', 'Cibinong', 'Sentul', 'Puncak'] },
  },
  {
    path: '/goodie-bag-murah',
    title: 'Goodie Bag Murah – Harga Grosir mulai {mulai}/pcs, Ready Stock | Bagus-Bagus',
    description: 'Goodie bag murah untuk event, sekolah, dan promosi: tas spunbond ready stock dengan harga grosir bertingkat dan sablon logo per warna per sisi. Gudang di Tangerang, kirim seluruh Indonesia.',
    crumb: 'Goodie bag murah',
    kicker: 'Harga grosir · Ready stock · Sablon hemat',
    h1: ['Goodie bag murah,', 'tetap rapi.'],
    lead: 'Cara paling hemat membuat goodie bag untuk acara atau promosi: pilih tas ready stock yang tepat, manfaatkan harga grosir, dan atur sablon logo seefisien mungkin. Harga di katalog kami mulai {mulai} per pcs.',
    checks: ['Harga mulai {mulai}/pcs', 'Harga grosir makin murah per jumlah', 'Sablon {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Apa yang membuat goodie bag murah?',
        paras: [
          'Harga goodie bag ditentukan oleh empat hal: bahan, ukuran, jumlah pesanan, dan sablon. Tas spunbond adalah bahan paling ekonomis karena ringan dan diproduksi massal, jadi hampir selalu menjadi pilihan termurah untuk jumlah besar. Ukuran juga berpengaruh: tas yang lebih kecil memakai bahan lebih sedikit, sehingga harganya lebih rendah.',
          'Jumlah pesanan menentukan harga per pcs. Di katalog kami, banyak produk memakai harga grosir bertingkat: semakin banyak yang kamu pesan, semakin murah harga per tasnya. Tabel harga tiap tingkat tertera langsung di halaman produk, jadi kamu bisa menghitung sendiri sebelum memesan.',
        ],
      },
      {
        h2: 'Cara menekan biaya sablon',
        paras: ['Biaya sablon dihitung {sablon}. Artinya, desain sederhana adalah cara termudah untuk berhemat:'],
        list: [
          'Pakai logo 1 warna. Logo berwarna-warni bisa disederhanakan menjadi satu warna tanpa kehilangan identitas.',
          'Sablon di satu sisi saja. Sisi kedua menggandakan biaya sablon per tas.',
          'Pilih warna tas yang kontras dengan warna logo agar satu warna sablon sudah terlihat jelas.',
          'Kalau tidak wajib berlogo, tas polos atau bermotif ready stock tidak perlu biaya sablon sama sekali.',
        ],
      },
      {
        h2: 'Murah tapi tidak murahan',
        paras: [
          'Goodie bag yang terlalu tipis atau jahitannya asal-asalan justru membuang anggaran karena cepat rusak dan tidak dipakai lagi. Yang kami sarankan adalah memilih tas yang pas untuk isinya, tidak berlebihan ukurannya, dengan jahitan rapi. Tas yang dipakai ulang oleh penerima akan terus membawa logo kamu, sehingga nilai promosinya jauh lebih besar dari harga per pcs-nya.',
          'Semua tas dikirim dari gudang kami di {alamat}, dan ongkir dihitung otomatis di checkout. Untuk pembeli di Tangerang, Jakarta, dan sekitarnya, jarak pengiriman yang dekat ikut membantu menekan total biaya.',
        ],
      },
    ],
    products: 'murah',
    productsTitle: 'Goodie bag dengan harga paling terjangkau',
    faqTitle: 'Tanya jawab goodie bag murah',
    faq: [
      ['Berapa harga goodie bag paling murah?', 'Harga di katalog kami saat ini mulai {mulai} per pcs, belum termasuk sablon dan ongkir. Harga per pcs bisa lebih rendah untuk jumlah yang lebih banyak sesuai tabel grosir di halaman produk.'],
      ['Bahan goodie bag apa yang paling murah?', 'Spunbond (non-woven) adalah bahan paling ekonomis untuk goodie bag, sekaligus ringan dan bisa dipakai berulang.'],
      ['Bagaimana cara hitung total biaya dengan sablon?', 'Total per tas = harga tas + (harga sablon per warna × jumlah warna × jumlah sisi). Sablon {sablon}. Setelah itu tambahkan ongkir yang dihitung di checkout.'],
      ['Apakah ada minimum order?', 'Ada. Minimum order mulai {moq} pcs per desain, sesuai yang tertera di halaman produk.'],
      ['Apakah tas murah bisa custom logo?', 'Bisa. Semua tas ready stock bisa disablon logo. Untuk paling hemat, gunakan logo 1 warna di satu sisi.'],
    ],
    related: [
      { href: '/blog/cara-hemat-pesan-goodie-bag-grosir', label: 'Cara hemat pesan goodie bag grosir' },
      { href: '/blog/custom-goodie-bag-tangerang-harga-murah', label: 'Custom goodie bag harga murah' },
      { href: '/blog/harga-sablon-goodie-bag', label: 'Cara menghitung harga sablon' },
      { href: '/blog/sablon-1-warna-vs-banyak-warna', label: 'Sablon 1 warna vs banyak warna' },
      { href: '/kategori/spunbond', label: 'Tas spunbond custom' },
    ],
    cta: { title: 'Mau hitung goodie bag termurah untuk acaramu?', text: 'Kirim jumlah, anggaran per pcs, dan logo kamu lewat WhatsApp. Kami carikan kombinasi tas dan sablon yang paling hemat.' },
    service: { name: 'Goodie bag murah', type: 'Goodie bag murah harga grosir' },
  },
  {
    path: '/tas-seminar-kit',
    title: 'Tas Seminar Kit Custom untuk Kantor & Event – Sablon Logo | Bagus-Bagus',
    description: 'Tas seminar kit custom untuk seminar, workshop, pelatihan, dan rapat kantor. Tas spunbond dan paperbag ready stock dengan sablon logo, harga grosir, dari gudang di Tangerang.',
    crumb: 'Tas seminar kit',
    kicker: 'Seminar · Workshop · Pelatihan · Rapat kerja',
    h1: ['Tas seminar kit', 'untuk kantor & event.'],
    lead: 'Tas untuk seminar kit peserta seminar, workshop, pelatihan, dan rapat kerja. Pilih tas spunbond atau paperbag ready stock, sablon logo instansi atau sponsor, lalu isi dengan perlengkapan acara kamu.',
    checks: ['Ready stock untuk acara mendadak', 'Sablon logo instansi & sponsor', 'Harga grosir untuk ratusan peserta', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Apa itu seminar kit?',
        paras: [
          'Seminar kit adalah paket perlengkapan yang dibagikan kepada peserta saat registrasi. Isinya biasanya buku catatan, pulpen, map berisi materi atau jadwal, ID card, dan kadang snack atau suvenir dari sponsor. Semua perlengkapan itu dimasukkan ke dalam satu tas supaya mudah dibagikan dan dibawa peserta.',
          'Kami menyediakan tasnya. Isi seminar kit disiapkan oleh penyelenggara, sehingga kamu bebas memilih isi yang sesuai dengan anggaran dan tema acara.',
        ],
      },
      {
        h2: 'Memilih tas seminar yang tepat',
        paras: ['Beberapa hal yang perlu diperhatikan saat memilih tas seminar kit:'],
        list: [
          'Ukuran: pastikan tas muat isi terbesar, biasanya map atau buku catatan. Cek ukuran panjang × lebar × tinggi di halaman produk dan bandingkan dengan isi seminar kit kamu.',
          'Bahan: spunbond paling umum karena ringan, ekonomis, dan bisa dipakai lagi; paperbag memberi kesan lebih formal untuk acara eksklusif.',
          'Warna: pilih warna yang senada dengan identitas acara atau instansi, dan kontras dengan warna logo.',
          'Logo: sablon logo penyelenggara di satu sisi; logo sponsor bisa ditambahkan di sisi lain bila anggaran memungkinkan.',
        ],
      },
      {
        h2: 'Jadwal pemesanan untuk acara',
        paras: [
          'Kesalahan paling umum dalam menyiapkan seminar kit adalah memesan tas terlalu dekat dengan hari acara. Untuk tas polos atau bermotif ready stock, pesanan bisa diproses lebih cepat karena barangnya sudah ada di gudang. Untuk tas bersablon, ada proses pengecekan desain dan sablon yang membutuhkan waktu tambahan.',
          'Sampaikan tanggal acara dan jumlah peserta sejak awal lewat WhatsApp. Tim kami akan mengecek stok dan antrean sablon, lalu memberi estimasi sebelum kamu membayar. Barang dikirim dari gudang kami di {alamat} lewat kurir, dengan ongkir yang dihitung otomatis di checkout.',
        ],
      },
    ],
    products: 'Spunbond',
    productsTitle: 'Tas spunbond yang cocok untuk seminar kit',
    faqTitle: 'Tanya jawab tas seminar kit',
    faq: [
      ['Apakah Bagus-Bagus juga menyediakan isi seminar kit?', 'Kami fokus menyediakan tasnya: spunbond, paperbag, dan coolerbag, ready stock maupun dengan sablon logo. Isi seminar kit seperti buku dan pulpen disiapkan oleh penyelenggara.'],
      ['Ukuran tas seminar yang muat map dokumen berapa?', 'Bandingkan ukuran map atau buku terbesar di seminar kit kamu dengan ukuran tas yang tertera di halaman produk. Kalau ragu, kirim ukuran isinya lewat WhatsApp dan tim kami bantu pilihkan.'],
      ['Bisa sablon logo instansi dan logo sponsor sekaligus?', 'Bisa, misalnya logo instansi di sisi depan dan logo sponsor di sisi belakang. Sablon {sablon}, jadi dua sisi berarti biaya sablon dihitung untuk masing-masing sisi.'],
      ['Berapa minimum order tas seminar?', 'Minimum order mulai {moq} pcs per desain, sesuai yang tertera di halaman produk.'],
    ],
    related: [
      { href: '/blog/goodie-bag-seminar-acara-kantor', label: 'Goodie bag untuk seminar & acara kantor' },
      { href: '/blog/ukuran-tas-spunbond', label: 'Panduan ukuran tas spunbond' },
      { href: '/blog/tips-order-goodie-bag-deadline-event', label: 'Tips order goodie bag untuk deadline event' },
      { href: '/blog/cara-memilih-goodie-bag-untuk-event', label: 'Cara memilih goodie bag untuk event' },
      { href: '/goodie-bag-jakarta', label: 'Goodie bag Jakarta' },
    ],
    cta: { title: 'Siapkan tas seminar kit sekarang', text: 'Kirim tanggal acara, jumlah peserta, dan logo yang mau disablon. Kami bantu pilih tas dan hitung harganya.' },
    service: { name: 'Tas seminar kit custom', type: 'Tas seminar kit & goodie bag acara' },
  },
];

landingPages.push(...landingPagesKota);

export const landingByPath = (path: string) => landingPages.find(p => p.path === path);

/** Halaman area untuk tautan di beranda & footer. */
export const AREA_LINKS: { href: string; label: string }[] = [
  { href: '/supplier-goodie-bag-tangerang', label: 'Tangerang' },
  { href: '/goodie-bag-jakarta', label: 'Jakarta' },
  { href: '/goodie-bag-tangerang-selatan', label: 'Tangerang Selatan' },
  { href: '/goodie-bag-bekasi', label: 'Bekasi' },
  { href: '/goodie-bag-depok', label: 'Depok' },
  { href: '/goodie-bag-bogor', label: 'Bogor' },
];

/** Halaman kota di luar Jabodetabek (beranda & halaman area). */
export const AREA_LINKS_KOTA: { href: string; label: string }[] = [
  { href: '/goodie-bag-bandung', label: 'Bandung' },
  { href: '/goodie-bag-karawang', label: 'Karawang' },
  { href: '/goodie-bag-serang-cilegon', label: 'Serang & Cilegon' },
  { href: '/goodie-bag-semarang', label: 'Semarang' },
  { href: '/goodie-bag-yogyakarta', label: 'Jogja' },
  { href: '/goodie-bag-surabaya', label: 'Surabaya' },
  { href: '/goodie-bag-bali', label: 'Bali' },
  { href: '/goodie-bag-medan', label: 'Medan' },
  { href: '/goodie-bag-makassar', label: 'Makassar' },
];

/** Semua halaman area (Jabodetabek + kota lain), dipakai /area-layanan dan blok "kota lain" di tiap halaman area. */
export const ALL_AREA_LINKS: { href: string; label: string }[] = [...AREA_LINKS, ...AREA_LINKS_KOTA];
