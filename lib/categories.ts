/**
 * Kategori produk. `body` = paragraf pendek lama (dipakai di beberapa tempat), `title` = <title> halaman kategori,
 * `sections` + `faq` = isi panjang di bawah katalog (/kategori/[slug]).
 * Token {mulai} = harga termurah di kategori itu, {moq} = MOQ terkecil, {sablon} = harga sablon (diisi saat render).
 */
type Cat = {
  name: string; h1: string; desc: string; body: string; title: string;
  sections: { h3: string; paras: string[] }[];
  faq: [string, string][];
};

export const categories = {
  spunbond: {
    name: 'Spunbond',
    h1: 'Tas Spunbond (Spunbond Bag) Custom & Polos',
    title: 'Jual Tas Spunbond (Spunbond Bag) Custom & Polos, Harga Grosir | Bagus-Bagus',
    desc: 'Spunbond bag polos dan custom sablon logo, harga grosir. Tas spunbond ringan, kuat, dan bisa dipakai berulang. Cocok untuk goodie bag event, seminar, promosi brand, dan kebutuhan retail, lengkap dengan opsi sablon logo.',
    body: 'Spunbond adalah bahan kain non-woven yang ringan dan ekonomis, sehingga banyak dipilih untuk goodie bag dalam jumlah besar. Ukuran, warna, dan sablon bisa disesuaikan dengan identitas brand kamu. Untuk reseller, MOQ dan harga per pcs tertera jelas di setiap produk.',
    sections: [
      { h3: 'Kenapa tas spunbond paling banyak dipilih', paras: [
        'Spunbond adalah kain non-woven yang dibuat dari serat polypropylene yang direkatkan dengan panas, bukan ditenun. Hasilnya bahan yang ringan, cukup kuat untuk membawa buku, kotak snack, atau barang belanja, dan harganya jauh lebih ekonomis dibanding kanvas atau blacu. Karena itu tas spunbond menjadi pilihan utama untuk goodie bag seminar, acara kantor, wisuda, bazar, dan tas belanja toko.',
        'Di katalog kami, tas spunbond tersedia polos maupun bermotif, dalam berbagai warna dan ukuran. Harga mulai {mulai} per pcs, dan banyak produk memakai harga grosir bertingkat sehingga harga per pcs makin turun untuk jumlah yang lebih banyak.',
      ] },
      { h3: 'Harga tas spunbond', paras: [
        'Harga tas spunbond polos di katalog kami mulai {mulai} per pcs. Harga per pcs tergantung ukuran, model, dan jumlah pesanan: makin banyak yang dipesan, makin rendah harga per pcs-nya, sesuai tabel harga grosir di halaman tiap produk. Biaya sablon logo dan ongkir dihitung terpisah.',
      ] },
      { h3: 'Tas spunbond polos atau custom sablon', paras: [
        'Tas spunbond polos cocok untuk toko, tas belanja, atau kebutuhan yang tidak memerlukan logo. Kalau tas dipakai untuk promosi atau acara, versi custom dengan sablon logo membuat brand kamu ikut terlihat setiap kali tas dibawa.',
      ] },
      { h3: 'Custom sablon logo di tas spunbond', paras: [
        'Semua tas spunbond ready stock bisa disablon logo perusahaan, sekolah, komunitas, atau toko kamu. Biaya sablon {sablon}, jadi logo satu warna di satu sisi adalah pilihan paling hemat. Pilih warna tas yang kontras dengan warna logo supaya hasil sablon terlihat jelas.',
      ] },
      { h3: 'Tips memilih ukuran dan warna', paras: [
        'Mulailah dari isi yang akan dimasukkan: map dan buku catatan untuk seminar, kotak makanan untuk acara, atau barang dagangan untuk toko. Ukuran panjang × lebar × tinggi setiap produk tertera di halaman produk. Untuk acara dengan banyak peserta, pilih model yang stoknya cukup supaya semua tas seragam.',
      ] },
    ],
    faq: [
      ['Apa itu spunbond bag?', 'Spunbond bag adalah sebutan lain untuk tas spunbond, yaitu tas dari kain non-woven polypropylene yang ringan, ekonomis, dan bisa dipakai berulang. Tas ini paling sering dipakai sebagai goodie bag, tas seminar, dan tas belanja.'],
      ['Ada tas spunbond polos tanpa sablon?', 'Ada. Tas spunbond di katalog bisa dibeli polos tanpa sablon, atau ditambah sablon logo bila perlu.'],
      ['Berapa harga tas spunbond per pcs?', 'Harga tas spunbond di katalog kami mulai {mulai} per pcs, belum termasuk sablon dan ongkir. Harga grosir per jumlah tertera di halaman setiap produk.'],
      ['Apakah tas spunbond bisa dicuci dan dipakai ulang?', 'Bisa dipakai berulang untuk belanja atau membawa barang ringan. Cara mencuci dan merawatnya kami bahas di artikel cara merawat tas spunbond di blog kami.'],
      ['Berapa minimum order tas spunbond?', 'Minimum order mulai {moq} pcs per desain, sesuai yang tertera di halaman produk.'],
      ['Bisa sablon logo di tas spunbond?', 'Bisa. Sablon logo {sablon}.'],
    ],
  },
  paperbag: {
    name: 'Paperbag',
    h1: 'Paperbag Custom',
    title: 'Paper Bag Custom & Ready Stock, Harga Grosir | Bagus-Bagus',
    desc: 'Paper bag custom dengan tampilan rapi dan premium untuk toko, hampers, souvenir, dan packaging brand. Ukuran dan desain bisa dicustom sesuai kebutuhan.',
    body: 'Paperbag memberi kesan profesional pada produk yang kamu jual atau bagikan. Cocok untuk toko fashion, kuliner, souvenir pernikahan, hingga hampers. Kamu bisa menyesuaikan ukuran, motif, dan logo agar kemasan memperkuat brand.',
    sections: [
      { h3: 'Paperbag untuk toko, hampers, dan souvenir', paras: [
        'Paperbag memberi kesan rapi dan premium, sehingga cocok untuk produk yang ingin tampil lebih eksklusif: pakaian dan aksesori di toko fashion, kue dan oleh-oleh, hampers hari raya, souvenir pernikahan, sampai tas tamu untuk acara formal. Paperbag juga sering dipilih brand yang ingin kemasannya ikut menjadi bagian dari pengalaman pelanggan.',
        'Pilihan paperbag di katalog kami terdiri dari warna polos, motif, dan desain dengan aksen seperti pita, tersedia dalam beberapa ukuran. Harga mulai {mulai} per pcs, dengan harga grosir bertingkat di banyak produk.',
      ] },
      { h3: 'Custom logo di paperbag', paras: [
        'Logo toko atau brand bisa disablon di paperbag ready stock. Biaya sablon {sablon}. Untuk paperbag berwarna gelap, logo warna terang seperti putih atau emas biasanya memberi hasil paling elegan.',
      ] },
      { h3: 'Memilih ukuran paperbag', paras: [
        'Ukur produk terbesar yang akan dimasukkan, lalu tambahkan sedikit ruang agar mudah dimasukkan dan dikeluarkan. Untuk hampers, perhatikan tinggi isi seperti botol atau toples. Ukuran tiap paperbag tertera di halaman produk; kalau ragu, kirim ukuran produk kamu lewat WhatsApp dan kami bantu pilihkan.',
      ] },
    ],
    faq: [
      ['Berapa harga paperbag per pcs?', 'Harga paperbag di katalog kami mulai {mulai} per pcs, belum termasuk sablon dan ongkir. Harga grosir tertera di halaman setiap produk.'],
      ['Paperbag cocok untuk apa saja?', 'Untuk kemasan toko fashion dan kuliner, hampers, souvenir pernikahan, oleh-oleh, dan tas tamu acara formal.'],
      ['Berapa minimum order paperbag?', 'Minimum order mulai {moq} pcs per desain, sesuai yang tertera di halaman produk.'],
      ['Bisa sablon logo toko di paperbag?', 'Bisa. Sablon logo {sablon}.'],
    ],
  },
  coolerbag: {
    name: 'Coolerbag',
    h1: 'Coolerbag Custom',
    title: 'Cooler Bag Custom & Ready Stock, Harga Grosir | Bagus-Bagus',
    desc: 'Cooler bag custom untuk membawa makanan dan minuman tetap dingin. Cocok untuk katering, frozen food, delivery, dan merchandise brand.',
    body: 'Coolerbag banyak dipakai pelaku usaha kuliner, katering, dan toko frozen food untuk pengiriman maupun merchandise. Tersedia berbagai ukuran, dan tampilannya bisa disesuaikan dengan logo atau motif brand kamu.',
    sections: [
      { h3: 'Coolerbag untuk usaha kuliner dan frozen food', paras: [
        'Coolerbag memiliki lapisan dalam yang membantu menahan suhu, sehingga makanan dan minuman dingin tetap terjaga lebih lama selama dibawa. Tas ini banyak dipakai usaha frozen food, katering, toko kue dan es krim, serta layanan antar makanan. Untuk pembeli, coolerbag juga punya nilai pakai ulang yang tinggi, sehingga logo brand kamu ikut terbawa setiap kali tas dipakai.',
        'Coolerbag di katalog kami tersedia dalam berbagai warna polos. Harga mulai {mulai} per pcs, dengan harga grosir bertingkat di banyak produk.',
      ] },
      { h3: 'Coolerbag sebagai merchandise dan bingkisan', paras: [
        'Selain untuk usaha kuliner, coolerbag cocok sebagai merchandise perusahaan, bingkisan karyawan, atau goodie bag acara keluarga dan piknik. Logo bisa disablon di bagian depan; biaya sablon {sablon}.',
      ] },
      { h3: 'Tips memilih coolerbag', paras: [
        'Sesuaikan ukuran dengan isi yang paling sering dibawa, misalnya beberapa kotak makanan atau botol minuman. Tambahkan ice gel di dalam tas untuk perjalanan yang lebih lama. Ukuran tiap produk tertera di halaman produk.',
      ] },
    ],
    faq: [
      ['Berapa harga coolerbag per pcs?', 'Harga coolerbag di katalog kami mulai {mulai} per pcs, belum termasuk sablon dan ongkir. Harga grosir tertera di halaman setiap produk.'],
      ['Apakah coolerbag bisa menjaga makanan tetap dingin?', 'Coolerbag membantu menahan suhu dingin lebih lama dibanding tas biasa. Untuk perjalanan panjang, tambahkan ice gel atau ice pack di dalamnya.'],
      ['Berapa minimum order coolerbag?', 'Minimum order mulai {moq} pcs per desain, sesuai yang tertera di halaman produk.'],
      ['Bisa sablon logo di coolerbag?', 'Bisa. Sablon logo {sablon}.'],
    ],
  },
} as const satisfies Record<string, Cat>;
export type CategorySlug = keyof typeof categories;
