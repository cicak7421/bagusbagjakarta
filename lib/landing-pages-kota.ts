import type { LandingPageData } from '@/lib/landing-pages';

/**
 * Halaman area di luar Jabodetabek. Aturan isinya sama dengan lib/landing-pages.ts: hanya fakta yang benar
 * (gudang di Tangerang, kirim lewat kurir/ekspedisi, ongkir dihitung di checkout), tanpa janji waktu kirim,
 * tanpa nama klien. Setiap kota punya teks sendiri sesuai kebutuhan di kota itu.
 */
const TITLE = (kota: string) => `Goodie Bag ${kota} – Custom Sablon Logo & Ready Stock | Bagus-Bagus`;
const SERVICE = 'Supplier goodie bag custom & ready stock';

const KIRIM_JAUH = (kota: string) =>
  `Semua pesanan dikirim dari gudang kami di {alamat}. Untuk ${kota}, ongkir dihitung otomatis di checkout sesuai alamat dan berat paket, jadi biayanya terlihat sebelum kamu membayar. Untuk pesanan besar, tanyakan lewat WhatsApp: tim kami bantu membandingkan pilihan kurir dan ekspedisi supaya ongkos per pcs tetap hemat.`;

const FAQ_UMUM = (kota: string): [string, string][] => [
  [`Apakah bisa kirim goodie bag ke ${kota}?`, `Bisa. Kami mengirim ke ${kota} dan seluruh Indonesia lewat kurir atau ekspedisi. Ongkir dihitung otomatis di checkout sesuai alamat dan berat paket.`],
  ['Berapa minimum order?', 'Minimum order mulai {moq} pcs per desain. Semakin banyak jumlahnya, harga per pcs mengikuti harga grosir yang tertera di halaman produk.'],
  ['Berapa biaya sablon logo?', 'Sablon logo {sablon}. Harga akhir dikonfirmasi tim sesuai area sablon, jenis tas, dan jumlah pesanan.'],
];

export const landingPagesKota: LandingPageData[] = [
  {
    path: '/goodie-bag-bandung',
    title: TITLE('Bandung'),
    description: 'Goodie bag custom untuk kampus, event, kantor, dan brand fashion & kuliner di Bandung. Tas spunbond, paper bag, cooler bag ready stock + sablon logo, kirim ke Bandung Raya.',
    crumb: 'Goodie bag Bandung',
    kicker: 'Kota Bandung · Cimahi · Kabupaten Bandung · Bandung Barat',
    h1: ['Goodie bag custom', 'Bandung.'],
    lead: 'Goodie bag untuk acara kampus, seminar, brand distro dan kuliner, serta kantor di Bandung Raya. Pilih tas spunbond, paper bag, atau cooler bag ready stock, lalu tambahkan sablon logo kamu.',
    checks: ['Cocok untuk brand & UMKM kreatif', 'Ready stock berbagai warna & motif', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Kebutuhan goodie bag di Bandung',
        paras: [
          'Bandung adalah kota kampus dan kota industri kreatif. Panitia ospek, seminar, wisuda, dan acara himpunan mahasiswa sering memesan goodie bag untuk peserta, biasanya tas spunbond dengan sablon logo acara yang ringan dan ekonomis.',
          'Di sisi lain, banyak brand fashion, distro, toko oleh-oleh, dan usaha kuliner di Bandung yang butuh tas belanja bermerek. Untuk produk fashion, paper bag dengan logo memberi kesan rapi dan premium, sedangkan tas spunbond bisa dipakai ulang oleh pembeli sehingga logomu ikut terlihat di jalan.',
        ],
      },
      {
        h2: 'Wilayah Bandung Raya yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Kota Bandung (Coblong, Sukajadi, Cicendo, Lengkong, Buahbatu, Antapani, Arcamanik, Ujungberung, dan kecamatan lainnya), Kota Cimahi, Kabupaten Bandung (Soreang, Baleendah, Dayeuhkolot, Rancaekek, Bojongsoang), Kabupaten Bandung Barat (Lembang, Padalarang, Ngamprah), serta Jatinangor di Kabupaten Sumedang.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Bandung',
        paras: [KIRIM_JAUH('Bandung')],
      },
      {
        h2: 'Tips memilih tas untuk brand di Bandung',
        paras: ['Beberapa hal yang sering membantu brand dan panitia acara di Bandung:'],
        list: [
          'Untuk tas belanja toko, pilih ukuran yang muat produk terbesar yang kamu jual. Ukuran tiap tas tertera di halaman produk.',
          'Logo satu warna di satu sisi paling hemat; tambahkan warna atau sisi kedua kalau anggaran memungkinkan.',
          'Untuk acara kampus, siapkan jumlah peserta plus cadangan sekitar 5–10%.',
          'Kirim file logo dalam format vektor atau PNG resolusi tinggi agar hasil sablon tajam.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Bandung',
    faqTitle: 'Tanya jawab goodie bag Bandung',
    faq: [
      ...FAQ_UMUM('Bandung'),
      ['Tas apa yang cocok untuk brand fashion atau distro?', 'Paper bag dengan logo brand paling sering dipilih karena terlihat premium. Kalau ingin tas yang dipakai ulang oleh pembeli, tas spunbond dengan sablon logo bisa jadi pilihan yang lebih awet.'],
    ],
    related: [
      { href: '/kategori/paperbag', label: 'Paper bag custom' },
      { href: '/kategori/spunbond', label: 'Tas spunbond custom' },
      { href: '/blog/paperbag-custom-untuk-umkm', label: 'Paper bag custom untuk UMKM' },
      { href: '/blog/cara-menyiapkan-file-desain-sablon', label: 'Cara menyiapkan file desain sablon' },
      { href: '/goodie-bag-karawang', label: 'Goodie bag Karawang' },
    ],
    cta: { title: 'Pesan goodie bag untuk Bandung?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo kamu lewat WhatsApp. Kami hitungkan harga dan ongkirnya.' },
    service: { name: 'Goodie bag custom Bandung', type: SERVICE, areaServed: ['Kota Bandung', 'Kota Cimahi', 'Kabupaten Bandung', 'Kabupaten Bandung Barat', 'Jatinangor'] },
  },
  {
    path: '/goodie-bag-karawang',
    title: TITLE('Karawang'),
    description: 'Goodie bag custom untuk perusahaan dan pabrik di kawasan industri Karawang & Cikampek, sekolah, dan UMKM. Spunbond, paper bag, cooler bag ready stock, sablon logo, harga grosir.',
    crumb: 'Goodie bag Karawang',
    kicker: 'Karawang Barat · Karawang Timur · Telukjambe · Cikampek',
    h1: ['Goodie bag custom', 'Karawang.'],
    lead: 'Goodie bag untuk perusahaan dan pabrik di kawasan industri Karawang dan Cikampek, sekolah, serta UMKM. Pesan jumlah besar dengan harga grosir dan sablon logo perusahaan.',
    checks: ['Cocok untuk pesanan jumlah besar', 'Harga grosir bertingkat', 'Sablon logo {sablon}', 'Kirim lewat kurir dari Tangerang'],
    blocks: [
      {
        h2: 'Goodie bag untuk perusahaan di kawasan industri',
        paras: [
          'Karawang dikenal dengan kawasan industrinya yang besar, terutama di sekitar Telukjambe dan Cikampek. Perusahaan di sini sering membutuhkan goodie bag untuk family gathering, ulang tahun perusahaan, kegiatan K3, bingkisan hari raya, dan perlengkapan pelatihan karyawan baru.',
          'Untuk pesanan ratusan sampai ribuan pcs, pilih satu model ready stock yang stoknya cukup supaya warna dan ukurannya seragam, lalu sablon logo perusahaan dengan jumlah warna yang efisien. Bagian HR atau pembelian bisa meminta rincian harga lewat WhatsApp sebelum mengajukan anggaran.',
        ],
      },
      {
        h2: 'Wilayah Karawang yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Kabupaten Karawang, termasuk Karawang Barat, Karawang Timur, Telukjambe Barat, Telukjambe Timur, Klari, Cikampek, Kotabaru, Purwasari, Rengasdengklok, dan Cilamaya. Untuk Cikarang dan kawasan industri Bekasi, lihat halaman goodie bag Bekasi kami.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Karawang',
        paras: [KIRIM_JAUH('Karawang')],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Karawang',
    faqTitle: 'Tanya jawab goodie bag Karawang',
    faq: [
      ...FAQ_UMUM('Karawang'),
      ['Bisa minta penawaran harga untuk pengajuan anggaran perusahaan?', 'Bisa. Kirim jenis tas, jumlah, dan logo lewat WhatsApp. Tim kami menyiapkan rincian harga tas dan sablon untuk kamu ajukan ke perusahaan.'],
    ],
    related: [
      { href: '/goodie-bag-bekasi', label: 'Goodie bag Bekasi & Cikarang' },
      { href: '/blog/cara-hemat-pesan-goodie-bag-grosir', label: 'Cara hemat pesan goodie bag grosir' },
      { href: '/blog/goodie-bag-seminar-acara-kantor', label: 'Goodie bag untuk acara kantor' },
      { href: '/tas-seminar-kit', label: 'Tas seminar kit' },
      { href: '/goodie-bag-bandung', label: 'Goodie bag Bandung' },
    ],
    cta: { title: 'Butuh goodie bag untuk perusahaan di Karawang?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo perusahaan lewat WhatsApp. Kami hitungkan harga grosir dan ongkirnya.' },
    service: { name: 'Goodie bag custom Karawang', type: SERVICE, areaServed: ['Kabupaten Karawang', 'Telukjambe', 'Cikampek', 'Klari', 'Rengasdengklok'] },
  },
  {
    path: '/goodie-bag-serang-cilegon',
    title: TITLE('Serang & Cilegon'),
    description: 'Goodie bag custom untuk instansi, perusahaan industri, sekolah, dan UMKM di Serang dan Cilegon. Spunbond, paper bag, cooler bag ready stock + sablon logo, dikirim dari Tangerang, masih satu provinsi Banten.',
    crumb: 'Goodie bag Serang & Cilegon',
    kicker: 'Kota Serang · Kabupaten Serang · Cilegon · Pandeglang',
    h1: ['Goodie bag custom', 'Serang & Cilegon.'],
    lead: 'Goodie bag untuk instansi pemerintah, perusahaan industri, sekolah, dan UMKM di Serang dan Cilegon. Gudang kami di Tangerang, masih satu provinsi Banten.',
    checks: ['Masih satu provinsi Banten', 'Ready stock, bisa langsung dipesan', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Goodie bag untuk instansi dan acara pemerintahan',
        paras: [
          'Sebagai ibu kota Provinsi Banten, Kota Serang menjadi pusat kegiatan instansi pemerintah: rapat koordinasi, sosialisasi, bimbingan teknis, dan pelatihan. Goodie bag dengan sablon logo instansi dan nama acara membuat perlengkapan peserta rapi dan seragam.',
          'Untuk acara seperti ini, tas spunbond ukuran sedang yang muat map dan buku catatan paling sering dipilih. Kami bisa membantu menyiapkan rincian harga untuk kebutuhan administrasi pengadaan.',
        ],
      },
      {
        h2: 'Perusahaan industri di Cilegon dan Kabupaten Serang',
        paras: [
          'Cilegon dan Kabupaten Serang punya banyak perusahaan industri, mulai dari baja, kimia, sampai manufaktur di kawasan seperti Cikande. Goodie bag sering dibutuhkan untuk kegiatan K3, family gathering, bingkisan hari raya, dan program CSR untuk warga sekitar.',
          'Untuk pembagian ke masyarakat dalam jumlah banyak, tas spunbond dengan sablon satu warna paling hemat, dan tas ini bisa dipakai ulang sebagai tas belanja.',
        ],
      },
      {
        h2: 'Wilayah yang kami layani',
        paras: [
          'Kami mengirim ke Kota Serang, Kabupaten Serang (termasuk Cikande, Kragilan, Ciruas, Kramatwatu, dan Anyer), Kota Cilegon (termasuk Merak dan Ciwandan), serta Pandeglang. Pengiriman dari gudang kami di {alamat} lewat kurir, dan ongkir dihitung otomatis di checkout sesuai alamat dan berat paket.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Serang & Cilegon',
    faqTitle: 'Tanya jawab goodie bag Serang & Cilegon',
    faq: [
      ...FAQ_UMUM('Serang dan Cilegon'),
      ['Bisa untuk program CSR atau pembagian ke warga?', 'Bisa. Tas spunbond dengan sablon logo perusahaan satu warna paling hemat untuk jumlah besar, dan bisa dipakai ulang oleh penerimanya sebagai tas belanja.'],
    ],
    related: [
      { href: '/supplier-goodie-bag-tangerang', label: 'Supplier goodie bag Tangerang' },
      { href: '/tas-seminar-kit', label: 'Tas seminar kit untuk acara instansi' },
      { href: '/blog/tas-ramah-lingkungan-pengganti-plastik', label: 'Tas ramah lingkungan pengganti plastik' },
      { href: '/blog/cara-hemat-pesan-goodie-bag-grosir', label: 'Cara hemat pesan goodie bag grosir' },
      { href: '/goodie-bag-murah', label: 'Goodie bag murah' },
    ],
    cta: { title: 'Pesan goodie bag untuk Serang atau Cilegon?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo lewat WhatsApp. Kami hitungkan harga dan ongkirnya.' },
    service: { name: 'Goodie bag custom Serang & Cilegon', type: SERVICE, areaServed: ['Kota Serang', 'Kabupaten Serang', 'Kota Cilegon', 'Pandeglang'] },
  },
  {
    path: '/goodie-bag-surabaya',
    title: TITLE('Surabaya'),
    description: 'Goodie bag custom untuk kantor, seminar, pameran, kampus, dan UMKM di Surabaya, Sidoarjo, dan Gresik. Tas spunbond, paper bag, cooler bag ready stock dengan sablon logo.',
    crumb: 'Goodie bag Surabaya',
    kicker: 'Surabaya · Sidoarjo · Gresik',
    h1: ['Goodie bag custom', 'Surabaya.'],
    lead: 'Goodie bag untuk kantor, seminar, pameran, kampus, dan UMKM di Surabaya dan sekitarnya. Pilih tas spunbond, paper bag, atau cooler bag ready stock, lalu tambahkan sablon logo kamu.',
    checks: ['Kirim ke seluruh Jawa Timur', 'Ready stock berbagai warna & motif', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Goodie bag untuk bisnis dan event di Surabaya',
        paras: [
          'Sebagai kota bisnis terbesar di Jawa Timur, Surabaya rutin menjadi tuan rumah seminar, pameran, konferensi, dan acara perusahaan. Penyelenggara biasanya membutuhkan goodie bag untuk peserta dan pengunjung booth, dan tas spunbond dengan sablon logo menjadi pilihan paling ekonomis untuk jumlah besar.',
          'Kampus di Surabaya juga sering memesan goodie bag untuk mahasiswa baru, wisuda, dan seminar. Sementara itu, pabrik dan perusahaan di Sidoarjo dan Gresik membutuhkannya untuk family gathering, bingkisan hari raya, dan pelatihan karyawan.',
        ],
      },
      {
        h2: 'UMKM dan kuliner Surabaya',
        paras: [
          'Untuk toko, kafe, dan usaha kuliner, paper bag dengan logo membuat kemasan terlihat rapi. Usaha frozen food dan katering bisa memakai cooler bag agar produk tetap dingin selama diantar ke pembeli.',
        ],
      },
      {
        h2: 'Wilayah yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Kota Surabaya, Kabupaten Sidoarjo, dan Kabupaten Gresik, serta kota lain di Jawa Timur seperti Malang, Mojokerto, Pasuruan, dan Jember.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Surabaya',
        paras: [KIRIM_JAUH('Surabaya'), 'Untuk acara dengan tanggal pasti, kabari kami sejak awal supaya ada cukup waktu untuk sablon dan pengiriman antarkota.'],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Surabaya',
    faqTitle: 'Tanya jawab goodie bag Surabaya',
    faq: [
      ...FAQ_UMUM('Surabaya'),
      ['Tas apa yang cocok untuk pameran atau booth?', 'Tas spunbond dengan sablon logo paling banyak dipakai untuk dibagikan di booth karena ringan dan murah per pcs. Pilih ukuran yang muat brosur dan sampel produk.'],
    ],
    related: [
      { href: '/kategori/spunbond', label: 'Tas spunbond custom' },
      { href: '/kategori/coolerbag', label: 'Cooler bag custom' },
      { href: '/blog/coolerbag-custom-catering-frozen-food', label: 'Cooler bag untuk katering & frozen food' },
      { href: '/blog/tips-order-goodie-bag-deadline-event', label: 'Tips order goodie bag untuk deadline event' },
      { href: '/goodie-bag-semarang', label: 'Goodie bag Semarang' },
    ],
    cta: { title: 'Pesan goodie bag untuk Surabaya?', text: 'Kirim jumlah, jenis tas, tanggal acara, alamat kirim, dan logo lewat WhatsApp. Kami hitungkan harga dan ongkirnya.' },
    service: { name: 'Goodie bag custom Surabaya', type: SERVICE, areaServed: ['Kota Surabaya', 'Sidoarjo', 'Gresik', 'Jawa Timur'] },
  },
  {
    path: '/goodie-bag-semarang',
    title: TITLE('Semarang'),
    description: 'Goodie bag custom untuk kantor, sekolah, kampus, dan usaha oleh-oleh di Semarang dan Jawa Tengah. Tas spunbond, paper bag, cooler bag ready stock + sablon logo.',
    crumb: 'Goodie bag Semarang',
    kicker: 'Kota Semarang · Ungaran · Kendal · Demak',
    h1: ['Goodie bag custom', 'Semarang.'],
    lead: 'Goodie bag untuk kantor, sekolah, kampus, dan usaha oleh-oleh di Semarang dan sekitarnya. Ready stock tas spunbond, paper bag, dan cooler bag dengan sablon logo.',
    checks: ['Paper bag untuk oleh-oleh', 'Ready stock, bisa langsung dipesan', 'Sablon logo {sablon}', 'Kirim ke seluruh Jawa Tengah'],
    blocks: [
      {
        h2: 'Goodie bag untuk kantor, kampus, dan sekolah',
        paras: [
          'Semarang adalah ibu kota Jawa Tengah dengan banyak kantor pemerintahan, perusahaan, dan kampus. Goodie bag sering dipesan untuk rapat kerja, seminar, pelatihan, penerimaan mahasiswa baru, dan wisuda sekolah.',
          'Untuk acara seperti ini, tas spunbond dengan sablon logo satu atau dua warna paling sering dipilih karena ekonomis dan bisa dipakai ulang oleh peserta.',
        ],
      },
      {
        h2: 'Usaha oleh-oleh dan kuliner Semarang',
        paras: [
          'Semarang dikenal dengan oleh-olehnya. Toko oleh-oleh dan usaha kuliner bisa memakai paper bag dengan logo toko agar produk terlihat layak dijadikan buah tangan, atau cooler bag untuk produk yang perlu tetap dingin selama perjalanan pulang pembeli.',
        ],
      },
      {
        h2: 'Wilayah yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Kota Semarang (termasuk Semarang Tengah, Banyumanik, Tembalang, Candisari, Pedurungan, dan Ngaliyan), Kabupaten Semarang (Ungaran), Kendal, Demak, serta kota lain di Jawa Tengah seperti Solo, Salatiga, Kudus, dan Pekalongan.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Semarang',
        paras: [KIRIM_JAUH('Semarang')],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Semarang',
    faqTitle: 'Tanya jawab goodie bag Semarang',
    faq: [
      ...FAQ_UMUM('Semarang'),
      ['Tas apa yang cocok untuk toko oleh-oleh?', 'Paper bag dengan logo toko cocok untuk oleh-oleh kering dan kue. Untuk produk yang harus tetap dingin, gunakan cooler bag.'],
    ],
    related: [
      { href: '/kategori/paperbag', label: 'Paper bag custom' },
      { href: '/blog/paperbag-hampers-natal-tahun-baru-lebaran', label: 'Paper bag untuk hampers' },
      { href: '/blog/goodie-bag-acara-sekolah-wisuda-tangerang', label: 'Goodie bag untuk sekolah & wisuda' },
      { href: '/goodie-bag-yogyakarta', label: 'Goodie bag Yogyakarta' },
      { href: '/goodie-bag-surabaya', label: 'Goodie bag Surabaya' },
    ],
    cta: { title: 'Pesan goodie bag untuk Semarang?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo lewat WhatsApp. Kami hitungkan harga dan ongkirnya.' },
    service: { name: 'Goodie bag custom Semarang', type: SERVICE, areaServed: ['Kota Semarang', 'Kabupaten Semarang', 'Kendal', 'Demak', 'Jawa Tengah'] },
  },
  {
    path: '/goodie-bag-yogyakarta',
    title: TITLE('Jogja'),
    description: 'Goodie bag custom untuk kampus, seminar, event, hotel, dan UMKM oleh-oleh di Yogyakarta: Sleman, Bantul, Kota Jogja. Tas spunbond, paper bag, cooler bag ready stock + sablon logo.',
    crumb: 'Goodie bag Jogja',
    kicker: 'Kota Yogyakarta · Sleman · Bantul · Kulon Progo',
    h1: ['Goodie bag custom', 'Yogyakarta.'],
    lead: 'Goodie bag untuk acara kampus, seminar, event, hotel, dan usaha oleh-oleh di Jogja. Ready stock tas spunbond, paper bag, dan cooler bag dengan sablon logo.',
    checks: ['Cocok untuk acara kampus & seminar', 'Paper bag untuk oleh-oleh', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Goodie bag untuk kampus, seminar, dan event di Jogja',
        paras: [
          'Jogja adalah kota pelajar dengan puluhan kampus. Hampir setiap minggu ada seminar, konferensi, ospek, dan wisuda yang membutuhkan goodie bag untuk peserta. Tas spunbond dengan sablon logo acara paling sering dipilih karena ringan dan hemat untuk jumlah besar.',
          'Jogja juga sering menjadi tempat acara kantor dan konferensi nasional di hotel dan gedung pertemuan. Untuk acara seperti ini, tas dengan ukuran yang muat seminar kit, misalnya map, buku, dan pulpen, membuat perlengkapan peserta rapi.',
        ],
      },
      {
        h2: 'Oleh-oleh, wisata, dan UMKM',
        paras: [
          'Sebagai kota wisata, Jogja punya banyak toko oleh-oleh, kerajinan, dan kuliner. Paper bag dengan logo toko membuat produk terlihat siap jadi buah tangan, sedangkan tas spunbond bermerek bisa dipakai ulang oleh pembeli selama berwisata.',
        ],
      },
      {
        h2: 'Wilayah yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Daerah Istimewa Yogyakarta: Kota Yogyakarta, Sleman (termasuk Depok, Mlati, Ngaglik, dan Godean), Bantul, Kulon Progo, dan Gunungkidul. Ongkir dari gudang kami di {alamat} dihitung otomatis di checkout sesuai alamat dan berat paket.',
          'Untuk acara dengan tanggal pasti, kabari kami lewat WhatsApp sejak awal supaya ada cukup waktu untuk sablon dan pengiriman antarkota.',
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Jogja',
    faqTitle: 'Tanya jawab goodie bag Jogja',
    faq: [
      ...FAQ_UMUM('Yogyakarta'),
      ['Tas apa yang cocok untuk seminar kampus?', 'Tas spunbond dengan sablon logo acara paling sering dipilih karena ringan dan ekonomis. Pilih ukuran yang muat map A4 kalau peserta menerima materi cetak.'],
    ],
    related: [
      { href: '/tas-seminar-kit', label: 'Tas seminar kit' },
      { href: '/blog/ide-isi-goodie-bag', label: 'Ide isi goodie bag' },
      { href: '/blog/cara-memilih-goodie-bag-untuk-event', label: 'Cara memilih goodie bag untuk event' },
      { href: '/goodie-bag-semarang', label: 'Goodie bag Semarang' },
      { href: '/goodie-bag-murah', label: 'Goodie bag murah' },
    ],
    cta: { title: 'Pesan goodie bag untuk Jogja?', text: 'Kirim jumlah, jenis tas, tanggal acara, alamat kirim, dan logo lewat WhatsApp. Kami hitungkan harga dan ongkirnya.' },
    service: { name: 'Goodie bag custom Yogyakarta', type: SERVICE, areaServed: ['Kota Yogyakarta', 'Sleman', 'Bantul', 'Kulon Progo', 'Gunungkidul'] },
  },
  {
    path: '/goodie-bag-bali',
    title: TITLE('Bali'),
    description: 'Goodie bag custom untuk hotel, resort, MICE, toko souvenir, dan UMKM di Bali. Tas spunbond pakai ulang pengganti kantong plastik, paper bag, cooler bag + sablon logo.',
    crumb: 'Goodie bag Bali',
    kicker: 'Denpasar · Badung · Gianyar · Tabanan',
    h1: ['Goodie bag custom', 'Bali.'],
    lead: 'Goodie bag untuk hotel, resort, acara MICE, toko souvenir, dan UMKM di Bali. Tas spunbond yang bisa dipakai ulang, paper bag, dan cooler bag dengan sablon logo.',
    checks: ['Tas pakai ulang pengganti plastik', 'Cocok untuk hotel & MICE', 'Sablon logo {sablon}', 'Kirim ke seluruh Bali'],
    blocks: [
      {
        h2: 'Tas pakai ulang untuk toko dan retail di Bali',
        paras: [
          'Bali sudah membatasi kantong plastik sekali pakai sejak Peraturan Gubernur Bali Nomor 97 Tahun 2018. Karena itu banyak toko, minimarket, dan usaha souvenir beralih ke tas yang bisa dipakai ulang. Tas spunbond dengan logo toko adalah pilihan yang ekonomis, dan setiap kali dipakai ulang, logomu ikut terlihat.',
        ],
      },
      {
        h2: 'Hotel, resort, dan acara MICE',
        paras: [
          'Bali rutin menjadi tuan rumah konferensi, insentif perjalanan perusahaan, dan pernikahan. Penyelenggara sering membutuhkan goodie bag untuk peserta atau tamu, misalnya berisi jadwal acara, botol minum, dan suvenir. Hotel dan resort juga memakai tas bermerek untuk amenities atau belanja tamu.',
          'Untuk acara yang berlangsung di Bali, pastikan nama dan nomor penerima di lokasi sudah jelas, dan beri jeda waktu yang cukup untuk pengiriman antarpulau sebelum hari acara.',
        ],
      },
      {
        h2: 'Wilayah yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Bali, termasuk Denpasar, Kabupaten Badung (Kuta, Legian, Seminyak, Canggu, Jimbaran, Nusa Dua), Gianyar (Ubud), Tabanan, dan Buleleng.',
          KIRIM_JAUH('Bali'),
        ],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Bali',
    faqTitle: 'Tanya jawab goodie bag Bali',
    faq: [
      ...FAQ_UMUM('Bali'),
      ['Apa pengganti kantong plastik untuk toko di Bali?', 'Tas spunbond adalah pengganti yang paling ekonomis: kuat, bisa dipakai ulang, dan bisa disablon logo toko. Untuk produk premium, paper bag dengan logo juga bisa jadi pilihan.'],
    ],
    related: [
      { href: '/blog/tas-ramah-lingkungan-pengganti-plastik', label: 'Tas ramah lingkungan pengganti plastik' },
      { href: '/kategori/spunbond', label: 'Tas spunbond custom' },
      { href: '/kategori/paperbag', label: 'Paper bag custom' },
      { href: '/blog/cara-merawat-tas-spunbond', label: 'Cara merawat tas spunbond' },
      { href: '/goodie-bag-surabaya', label: 'Goodie bag Surabaya' },
    ],
    cta: { title: 'Pesan goodie bag untuk Bali?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo lewat WhatsApp. Kami hitungkan harga dan ongkir ke Bali.' },
    service: { name: 'Goodie bag custom Bali', type: SERVICE, areaServed: ['Denpasar', 'Kabupaten Badung', 'Gianyar', 'Tabanan', 'Bali'] },
  },
  {
    path: '/goodie-bag-medan',
    title: TITLE('Medan'),
    description: 'Goodie bag custom untuk perusahaan, kampus, sekolah, dan UMKM di Medan, Deli Serdang, dan Binjai. Tas spunbond, paper bag, cooler bag ready stock + sablon logo, kirim ke Sumatera Utara.',
    crumb: 'Goodie bag Medan',
    kicker: 'Medan · Deli Serdang · Binjai',
    h1: ['Goodie bag custom', 'Medan.'],
    lead: 'Goodie bag untuk perusahaan, kampus, sekolah, dan UMKM di Medan dan sekitarnya. Ready stock tas spunbond, paper bag, dan cooler bag dengan sablon logo, dikirim ke Sumatera Utara.',
    checks: ['Kirim ke seluruh Sumatera Utara', 'Harga grosir bertingkat', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Kebutuhan goodie bag di Medan',
        paras: [
          'Sebagai kota terbesar di Sumatera, Medan menjadi pusat kantor cabang perusahaan, kampus, dan pusat perdagangan. Goodie bag sering dipesan untuk seminar dan rapat kerja, acara kampus, kegiatan perusahaan perkebunan dan industri di sekitar Medan, serta bingkisan hari raya.',
          'Usaha kuliner dan toko oleh-oleh di Medan juga bisa memakai paper bag bermerek agar produk terlihat rapi, atau cooler bag untuk produk yang perlu tetap dingin.',
        ],
      },
      {
        h2: 'Wilayah yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Kota Medan, Kabupaten Deli Serdang (termasuk Lubuk Pakam, Tanjung Morawa, dan Percut Sei Tuan), Kota Binjai, serta kota lain di Sumatera Utara seperti Pematangsiantar dan Kisaran.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Medan',
        paras: [KIRIM_JAUH('Medan'), 'Karena pengiriman antarpulau, pesan lebih awal kalau goodie bag dibutuhkan untuk acara dengan tanggal pasti.'],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Medan',
    faqTitle: 'Tanya jawab goodie bag Medan',
    faq: [
      ...FAQ_UMUM('Medan'),
      ['Bagaimana supaya ongkir ke Medan lebih hemat?', 'Gabungkan pesanan dalam satu kiriman dan pilih tas yang ringan seperti spunbond. Untuk jumlah besar, tanyakan lewat WhatsApp: kami bantu membandingkan pilihan kurir dan ekspedisi.'],
    ],
    related: [
      { href: '/blog/cara-hemat-pesan-goodie-bag-grosir', label: 'Cara hemat pesan goodie bag grosir' },
      { href: '/goodie-bag-murah', label: 'Goodie bag murah' },
      { href: '/kategori/spunbond', label: 'Tas spunbond custom' },
      { href: '/blog/peluang-bisnis-reseller-goodie-bag', label: 'Peluang bisnis reseller goodie bag' },
      { href: '/goodie-bag-makassar', label: 'Goodie bag Makassar' },
    ],
    cta: { title: 'Pesan goodie bag untuk Medan?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo lewat WhatsApp. Kami hitungkan harga dan ongkir ke Medan.' },
    service: { name: 'Goodie bag custom Medan', type: SERVICE, areaServed: ['Kota Medan', 'Deli Serdang', 'Binjai', 'Sumatera Utara'] },
  },
  {
    path: '/goodie-bag-makassar',
    title: TITLE('Makassar'),
    description: 'Goodie bag custom untuk kantor, kampus, event, dan UMKM di Makassar, Gowa, dan Maros. Tas spunbond, paper bag, cooler bag ready stock + sablon logo, kirim ke Sulawesi Selatan.',
    crumb: 'Goodie bag Makassar',
    kicker: 'Makassar · Gowa · Maros',
    h1: ['Goodie bag custom', 'Makassar.'],
    lead: 'Goodie bag untuk kantor, kampus, event, dan UMKM di Makassar dan sekitarnya. Ready stock tas spunbond, paper bag, dan cooler bag dengan sablon logo, dikirim ke Sulawesi Selatan.',
    checks: ['Kirim ke Sulawesi Selatan', 'Ready stock berbagai warna & motif', 'Sablon logo {sablon}', 'Minimum order mulai {moq} pcs'],
    blocks: [
      {
        h2: 'Kebutuhan goodie bag di Makassar',
        paras: [
          'Makassar adalah pusat bisnis dan pendidikan di Indonesia timur. Kantor pemerintahan, perusahaan, dan kampus di sini rutin mengadakan seminar, pelatihan, dan acara wisuda yang membutuhkan goodie bag untuk peserta.',
          'Toko, kafe, dan usaha kuliner di Makassar bisa memakai paper bag bermerek atau tas spunbond yang dipakai ulang oleh pembeli, sehingga logo usaha ikut terlihat di luar toko.',
        ],
      },
      {
        h2: 'Wilayah yang kami layani',
        paras: [
          'Kami mengirim ke seluruh Kota Makassar, Kabupaten Gowa (termasuk Sungguminasa), Kabupaten Maros, dan Takalar, serta kota lain di Sulawesi Selatan.',
        ],
      },
      {
        h2: 'Pengiriman dari gudang kami ke Makassar',
        paras: [KIRIM_JAUH('Makassar'), 'Karena pengiriman antarpulau, pesan lebih awal kalau goodie bag dibutuhkan untuk acara dengan tanggal pasti.'],
      },
    ],
    products: 'all',
    productsTitle: 'Goodie bag ready stock untuk Makassar',
    faqTitle: 'Tanya jawab goodie bag Makassar',
    faq: [
      ...FAQ_UMUM('Makassar'),
      ['Tas apa yang paling hemat untuk dikirim jauh?', 'Tas spunbond paling ringan dan bisa dilipat rapi, sehingga ongkir per pcs lebih hemat dibanding tas yang lebih berat.'],
    ],
    related: [
      { href: '/blog/cara-hemat-pesan-goodie-bag-grosir', label: 'Cara hemat pesan goodie bag grosir' },
      { href: '/kategori/spunbond', label: 'Tas spunbond custom' },
      { href: '/tas-seminar-kit', label: 'Tas seminar kit' },
      { href: '/blog/harga-sablon-goodie-bag', label: 'Harga sablon goodie bag' },
      { href: '/goodie-bag-medan', label: 'Goodie bag Medan' },
    ],
    cta: { title: 'Pesan goodie bag untuk Makassar?', text: 'Kirim jumlah, jenis tas, alamat kirim, dan logo lewat WhatsApp. Kami hitungkan harga dan ongkir ke Makassar.' },
    service: { name: 'Goodie bag custom Makassar', type: SERVICE, areaServed: ['Kota Makassar', 'Gowa', 'Maros', 'Takalar', 'Sulawesi Selatan'] },
  },
];
