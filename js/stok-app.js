// ===== STOK-APP.JS — Vue.js App untuk Halaman Stok Bahan Ajar =====
// Tugas Praktik 2 | SITTA Universitas Terbuka

const { createApp, ref, computed, watch, reactive } = Vue;

createApp({
  setup() {
    // ─────────────────────────────────────────────
    // DATA REAKTIF
    // ─────────────────────────────────────────────

    // Ambil dari dataBahanAjar.js (global), beri id otomatis
    const stokData = ref(
      stok.map((item, idx) => ({ id: idx + 1, ...item }))
    );

    // Filter state — dua arah lewat v-model
    const filter = reactive({
      search: "",
      upbjj: "",
      kategori: "",
      sort: "",
      menipis: false,
      kosong: false,
    });

    // Modal & UI state
    const showTambah = ref(false);
    const showEdit   = ref(false);
    const editItem   = ref(null);
    const toast      = ref("");
    const watcherLog = ref("");

    // Form tambah bahan ajar baru
    const formTambah = reactive({
      kode: "", judul: "", kategori: "", upbjj: "",
      lokasiRak: "", qty: 0, safety: 0, harga: 0, catatanHTML: "",
    });

    // Error validasi form tambah
    const errors = reactive({});

    // ─────────────────────────────────────────────
    // COMPUTED PROPERTIES
    // ─────────────────────────────────────────────

    // Daftar stok setelah filter + sort (cache, tidak recompute kecuali dependency berubah)
    const filteredStok = computed(() => {
      let result = stokData.value;

      // Filter teks: kode atau judul
      if (filter.search.trim()) {
        const q = filter.search.toLowerCase();
        result = result.filter(
          (i) => i.kode.toLowerCase().includes(q) || i.judul.toLowerCase().includes(q)
        );
      }

      // Filter UPBJJ
      if (filter.upbjj) {
        result = result.filter((i) => i.upbjj === filter.upbjj);
      }

      // Filter Kategori (dependent — hanya aktif setelah UPBJJ dipilih)
      if (filter.upbjj && filter.kategori) {
        result = result.filter((i) => i.kategori === filter.kategori);
      }

      // Toggle: hanya stok menipis (qty < safety, qty > 0)
      if (filter.menipis) {
        result = result.filter((i) => i.qty > 0 && i.qty < i.safety);
      }

      // Toggle: hanya stok kosong
      if (filter.kosong) {
        result = result.filter((i) => i.qty === 0);
      }

      // Sort
      if (filter.sort) {
        const [key, dir] = filter.sort.split("-");
        result = [...result].sort((a, b) => {
          if (typeof a[key] === "string")
            return dir === "asc" ? a[key].localeCompare(b[key]) : b[key].localeCompare(a[key]);
          return dir === "asc" ? a[key] - b[key] : b[key] - a[key];
        });
      }

      return result;
    });

    // Statistik cepat (computed — hanya hitung ulang jika stokData berubah)
    const totalJudul   = computed(() => stokData.value.length);
    const jumlahAman   = computed(() => stokData.value.filter((i) => i.qty >= i.safety).length);
    const jumlahMenipis = computed(() => stokData.value.filter((i) => i.qty > 0 && i.qty < i.safety).length);
    const jumlahKosong  = computed(() => stokData.value.filter((i) => i.qty === 0).length);

    // ─────────────────────────────────────────────
    // WATCHERS
    // ─────────────────────────────────────────────

    // Watcher 1: ketika filter UPBJJ berubah → reset kategori (dependent options)
    watch(
      () => filter.upbjj,
      (newVal, oldVal) => {
        if (newVal !== oldVal) {
          filter.kategori = "";
          watcherLog.value = newVal
            ? `📍 UPBJJ diubah ke "${newVal}" — filter kategori direset.`
            : "";
          if (watcherLog.value) setTimeout(() => (watcherLog.value = ""), 3500);
        }
      }
    );

    // Watcher 2: toggle Kosong & Menipis saling eksklusif
    watch(
      () => filter.kosong,
      (val) => {
        if (val && filter.menipis) {
          filter.menipis = false;
          watcherLog.value = "🔄 Filter 'Menipis' dinonaktifkan karena 'Kosong' aktif.";
          setTimeout(() => (watcherLog.value = ""), 3500);
        }
      }
    );
    watch(
      () => filter.menipis,
      (val) => {
        if (val && filter.kosong) {
          filter.kosong = false;
          watcherLog.value = "🔄 Filter 'Kosong' dinonaktifkan karena 'Menipis' aktif.";
          setTimeout(() => (watcherLog.value = ""), 3500);
        }
      }
    );

    // Watcher 3: log konsol jika ada stok kosong
    watch(jumlahKosong, (n) => {
      if (n > 0) console.warn(`[SITTA] ⚠ ${n} bahan ajar stoknya KOSONG!`);
    }, { immediate: true });

    // ─────────────────────────────────────────────
    // METHODS
    // ─────────────────────────────────────────────

    function resetFilter() {
      Object.assign(filter, { search: "", upbjj: "", kategori: "", sort: "", menipis: false, kosong: false });
    }

    function openEdit(item) {
      editItem.value = { ...item }; // salin, jangan mutasi langsung
      showEdit.value = true;
    }

    function simpanEdit() {
      const idx = stokData.value.findIndex((i) => i.id === editItem.value.id);
      if (idx !== -1) {
        stokData.value[idx] = { ...editItem.value };
        showEdit.value = false;
        tampilkanToast("✅ Data berhasil diperbarui!");
      }
    }

    function validasiForm() {
      Object.keys(errors).forEach((k) => delete errors[k]);
      let ok = true;

      if (!formTambah.kode.trim()) {
        errors.kode = "Kode MK wajib diisi."; ok = false;
      } else if (stokData.value.some((i) => i.kode === formTambah.kode.trim())) {
        errors.kode = "Kode MK sudah terdaftar."; ok = false;
      }
      if (!formTambah.judul.trim())    { errors.judul    = "Nama mata kuliah wajib diisi."; ok = false; }
      if (!formTambah.kategori)        { errors.kategori = "Pilih kategori."; ok = false; }
      if (!formTambah.upbjj)           { errors.upbjj    = "Pilih UT-Daerah."; ok = false; }
      if (!formTambah.lokasiRak.trim()){ errors.lokasiRak= "Lokasi rak wajib diisi."; ok = false; }
      if (isNaN(formTambah.qty)  || formTambah.qty  < 0) { errors.qty    = "Stok tidak boleh negatif."; ok = false; }
      if (isNaN(formTambah.safety)||formTambah.safety< 0) { errors.safety = "Safety stok tidak boleh negatif."; ok = false; }
      if (!formTambah.harga || formTambah.harga <= 0)     { errors.harga  = "Harga harus lebih dari 0."; ok = false; }

      return ok;
    }

    function simpanTambah() {
      if (!validasiForm()) return;

      const newId = Math.max(...stokData.value.map((i) => i.id), 0) + 1;
      stokData.value.push({
        id: newId,
        kode:       formTambah.kode.trim(),
        judul:      formTambah.judul.trim(),
        kategori:   formTambah.kategori,
        upbjj:      formTambah.upbjj,
        lokasiRak:  formTambah.lokasiRak.trim(),
        harga:      formTambah.harga,
        qty:        formTambah.qty,
        safety:     formTambah.safety,
        catatanHTML: formTambah.catatanHTML || "—",
      });

      // Reset form
      Object.assign(formTambah, { kode: "", judul: "", kategori: "", upbjj: "", lokasiRak: "", qty: 0, safety: 0, harga: 0, catatanHTML: "" });
      showTambah.value = false;
      tampilkanToast("✅ Bahan ajar baru berhasil ditambahkan!");
    }

    function tampilkanToast(msg) {
      toast.value = msg;
      setTimeout(() => (toast.value = ""), 3000);
    }

    function formatRupiah(n) {
      return Number(n).toLocaleString("id-ID");
    }

    // ─────────────────────────────────────────────
    // EXPOSE ke template
    // ─────────────────────────────────────────────
    return {
      stokData, upbjjList, kategoriList,
      filter, filteredStok,
      totalJudul, jumlahAman, jumlahMenipis, jumlahKosong,
      showTambah, showEdit, editItem,
      formTambah, errors, toast, watcherLog,
      resetFilter, openEdit, simpanEdit, simpanTambah, formatRupiah,
    };
  },
}).mount("#stok-app");
