// ===== TRACKING-APP.JS — Vue.js App untuk Halaman Tracking DO =====
// Tugas Praktik 2 | SITTA Universitas Terbuka

const { createApp, ref, computed, watch, reactive } = Vue;

createApp({
  setup() {
    // ─────────────────────────────────────────────
    // DATA REAKTIF
    // ─────────────────────────────────────────────

    // Bangun array DO dari data tracking awal (dari dataBahanAjar.js)
    const daftarDO = ref(
      Object.entries(trackingAwal).map(([nomorDO, d]) => {
        const paketObj = paket.find((p) => p.kode === d.paket);
        return {
          nomorDO,
          nim:         d.nim,
          nama:        d.nama,
          ekspedisi:   d.ekspedisi,
          paketKode:   d.paket,
          paketNama:   paketObj ? paketObj.nama : d.paket,
          harga:       d.total,
          tanggal:     d.tanggalKirim,
          status:      d.status,
          isiPaket:    paketObj ? paketObj.isi : [],
          perjalanan:  d.perjalanan,
        };
      })
    );

    const selectedDO = ref(null);
    const showForm   = ref(false);
    const toast      = ref("");
    const watcherLog = ref("");

    // Form DO baru
    const formDO = reactive({
      nim: "", nama: "", ekspedisi: "", paketKode: "", tanggal: "",
    });
    const errDO = reactive({});

    const statusList = [
      "Menunggu Proses",
      "Diproses Gudang",
      "Diserahkan Ekspedisi",
      "Dalam Perjalanan",
      "Terkirim",
    ];

    // ─────────────────────────────────────────────
    // COMPUTED PROPERTIES
    // ─────────────────────────────────────────────

    // Nomor DO berikutnya — format DO{TAHUN}-{SEQ 4 digit}
    const nomorDOBaru = computed(() => {
      const tahun = new Date().getFullYear();
      const seq   = daftarDO.value.length + 1;
      return `DO${tahun}-${String(seq).padStart(4, "0")}`;
    });

    // Paket yang sedang dipilih di form (untuk tampilkan isi paket & harga)
    const paketDipilih = computed(() =>
      paket.find((p) => p.kode === formDO.paketKode) || null
    );

    // ─────────────────────────────────────────────
    // WATCHERS
    // ─────────────────────────────────────────────

    // Watcher 1: paket berubah → log info harga ke UI
    watch(
      () => formDO.paketKode,
      (newVal) => {
        const p = paket.find((p) => p.kode === newVal);
        if (p) {
          watcherLog.value = `💡 Paket dipilih: ${p.nama} — Rp ${formatRupiah(p.harga)}`;
          setTimeout(() => (watcherLog.value = ""), 4000);
        }
      }
    );

    // Watcher 2: status DO yang dipilih berubah → catat log
    watch(
      () => selectedDO.value?.status,
      (newStatus, oldStatus) => {
        if (newStatus && newStatus !== oldStatus) {
          watcherLog.value = `🔄 Status: "${oldStatus}" → "${newStatus}"`;
          setTimeout(() => (watcherLog.value = ""), 4000);
        }
      }
    );

    // Watcher 3: panjang daftar DO bertambah → log konsol
    watch(
      () => daftarDO.value.length,
      (n, old) => { if (n > old) console.log(`[SITTA] DO baru dibuat. Total: ${n} DO.`); }
    );

    // ─────────────────────────────────────────────
    // METHODS
    // ─────────────────────────────────────────────

    function toggleForm() { showForm.value = !showForm.value; }

    function pilihDO(do_) { selectedDO.value = do_; }

    function isiTanggalHariIni() {
      const d   = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      formDO.tanggal = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    function validasiDO() {
      Object.keys(errDO).forEach((k) => delete errDO[k]);
      let ok = true;
      if (!formDO.nim.trim())               { errDO.nim      = "NIM wajib diisi."; ok = false; }
      else if (!/^\d{9,12}$/.test(formDO.nim.trim())) { errDO.nim = "NIM harus 9–12 angka."; ok = false; }
      if (!formDO.nama.trim())              { errDO.nama     = "Nama wajib diisi."; ok = false; }
      if (!formDO.ekspedisi)                { errDO.ekspedisi= "Pilih ekspedisi."; ok = false; }
      if (!formDO.paketKode)               { errDO.paket    = "Pilih paket bahan ajar."; ok = false; }
      if (!formDO.tanggal)                  { errDO.tanggal  = "Tanggal kirim wajib diisi."; ok = false; }
      return ok;
    }

    function simpanDO() {
      if (!validasiDO()) return;

      const paketObj = paket.find((p) => p.kode === formDO.paketKode);
      const ekspObj  = pengirimanList.find((e) => e.kode === formDO.ekspedisi);
      const now      = new Date();
      const waktu    = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")} ${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}:${String(now.getSeconds()).padStart(2,"0")}`;

      const newDO = {
        nomorDO:   nomorDOBaru.value,
        nim:       formDO.nim.trim(),
        nama:      formDO.nama.trim(),
        ekspedisi: formDO.ekspedisi,
        ekspedisiNama: ekspObj ? ekspObj.nama : formDO.ekspedisi,
        paketKode: formDO.paketKode,
        paketNama: paketObj ? paketObj.nama : formDO.paketKode,
        harga:     paketObj ? paketObj.harga : 0,
        tanggal:   formDO.tanggal,
        status:    "Menunggu Proses",
        isiPaket:  paketObj ? paketObj.isi : [],
        perjalanan: [
          { waktu, keterangan: "DO dibuat — menunggu proses gudang" },
        ],
      };

      daftarDO.value.push(newDO);

      // Reset form
      Object.assign(formDO, { nim: "", nama: "", ekspedisi: "", paketKode: "", tanggal: "" });
      showForm.value   = false;
      selectedDO.value = newDO;
      tampilkanToast(`✅ ${newDO.nomorDO} berhasil dibuat!`);
    }

    function updateStatus(statusBaru) {
      if (!selectedDO.value) return;
      const idx = daftarDO.value.findIndex((d) => d.nomorDO === selectedDO.value.nomorDO);
      if (idx === -1) return;

      const now  = new Date();
      const waktu = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")} ${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}:${String(now.getSeconds()).padStart(2,"0")}`;

      daftarDO.value[idx].status = statusBaru;
      daftarDO.value[idx].perjalanan.push({ waktu, keterangan: `Status diperbarui: ${statusBaru}` });

      // Trigger reaktivitas (copy object)
      selectedDO.value = { ...daftarDO.value[idx], perjalanan: [...daftarDO.value[idx].perjalanan] };
      tampilkanToast(`🔄 Status diperbarui: ${statusBaru}`);
    }

    function statusBadgeClass(status) {
      const map = {
        "Menunggu Proses":     "badge-neutral",
        "Diproses Gudang":     "badge-info",
        "Diserahkan Ekspedisi":"badge-info",
        "Dalam Perjalanan":    "badge-warning",
        "Terkirim":            "badge-success",
      };
      return map[status] || "badge-neutral";
    }

    function formatRupiah(n) {
      return Number(n).toLocaleString("id-ID");
    }

    function tampilkanToast(msg) {
      toast.value = msg;
      setTimeout(() => (toast.value = ""), 3000);
    }

    // ─────────────────────────────────────────────
    // EXPOSE KE TEMPLATE
    // ─────────────────────────────────────────────
    return {
      daftarDO, selectedDO, showForm,
      formDO, errDO, toast, watcherLog,
      nomorDOBaru, paketDipilih,
      statusList, paket, pengirimanList,
      toggleForm, pilihDO, isiTanggalHariIni,
      simpanDO, updateStatus, statusBadgeClass, formatRupiah,
    };
  },
}).mount("#tracking-app");
