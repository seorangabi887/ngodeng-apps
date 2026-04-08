import React, { useState, useEffect } from 'react';
import { 
  Calculator, History, Save, Share2, Trash2, ChevronRight,
  Receipt, Wallet, ArrowLeft, Settings, Plus
} from 'lucide-react';

// --- FORMATTER & UTILS ---
const formatRp = (angka) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(angka || 0);
};

const formatDate = (dateString) => {
  if(!dateString) return '-';
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateString).toLocaleDateString('id-ID', options);
};

const generateId = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Date.now();

// --- DEFAULT DATA CONFIG ---
const defaultHPP = {
  operasional: [
    { id: 'cup', name: 'Cup & Kemasan (per trx)', value: 889 },
    { id: 'perlengkapan', name: 'Perlengkapan (per trx)', value: 500 },
    { id: 'bumbu', name: 'Bumbu (per trx)', value: 1000 },
    { id: 'gajiPokok', name: 'Gaji Pokok Harian', value: 40000 }, // <-- Diubah menjadi 40.000
    { id: 'gajiBonus', name: 'Bonus Gaji (% Omzet)', value: 5 },
  ],
  frozen: [
    { id: 'chikuwa', name: 'Chikuwa', value: 1164 },
    { id: 'fishroll', name: 'Fishroll', value: 1050 },
    { id: 'crabstick', name: 'Crabstick', value: 898 },
    { id: 'dumplingCheese', name: 'Dumpling Cheese', value: 2100 },
    { id: 'baksoMini', name: 'Bakso Mini', value: 630 },
    { id: 'kembangCumi', name: 'Kembang Cumi', value: 1547 },
    { id: 'baksoIkan', name: 'Bakso Ikan', value: 1444 },
    { id: 'baksoAyam', name: 'Bakso Ayam Besar', value: 1021 },
    { id: 'sosisBesar', name: 'Sosis Besar', value: 2019 },
    { id: 'sosisMini', name: 'Sosis Mini', value: 1050 },
  ],
  bahan: [
    { id: 'odeng', name: 'HPP Odeng (per tusuk)', value: 844 },
    { id: 'toppoki', name: 'HPP Toppoki (per porsi)', value: 2130 },
    { id: 'keju', name: 'HPP Keju (per porsi)', value: 850 },
    { id: 'creamer', name: 'HPP Creamer (per porsi)', value: 0 },
  ],
  custom: []
};

const defaultDompet = {
  items: [
    { id: 'd_topoki', name: 'TOPOKI', amount: 51000 },
    { id: 'd_keju', name: 'KEJU', amount: 10000 },
    { id: 'd_perlengkapan', name: 'PERLENGKAPAN', amount: 63000 },
    { id: 'd_kas', name: 'KAS', amount: 86000 },
    { id: 'd_cup', name: 'CUP', amount: 43000 },
    { id: 'd_kembalian', name: 'KEMBALIAN', amount: 50000 },
    { id: 'd_frozen', name: 'FROZEN FOOD', amount: 95000 },
    { id: 'd_bumbu', name: 'BUMBU', amount: 128000 },
    { id: 'd_odeng', name: 'ODENG', amount: 43000 },
  ],
  note: 'Dompet update shift pagi'
};

// --- UI COMPONENTS ---
const InputGroup = ({ title, children, actionBtn }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
    <div className="flex justify-between items-center mb-3">
      <h3 className="font-bold text-gray-800 flex items-center gap-2">
        <div className="w-2 h-5 bg-orange-500 rounded-full"></div>
        {title}
      </h3>
      {actionBtn}
    </div>
    <div className="space-y-3">
      {children}
    </div>
  </div>
);

const InputField = ({ label, name, value, onChange, placeholder = "0", type = "number", addon, readOnly=false }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 mb-1 line-clamp-1">{label}</label>
    <div className="relative">
      {addon && (
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <span className="text-gray-500 sm:text-sm">{addon}</span>
        </div>
      )}
      <input
        type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} readOnly={readOnly}
        className={`block w-full rounded-lg border-gray-300 bg-gray-50 border p-2 text-gray-900 focus:ring-orange-500 focus:border-orange-500 ${addon ? 'pl-9' : ''} ${readOnly ? 'opacity-70 bg-gray-200' : ''}`}
      />
    </div>
  </div>
);

// --- MAIN APP ---
export default function App() {
  const [activeTab, setActiveTab] = useState('input');
  
  const [hppConfig, setHppConfig] = useState(defaultHPP);
  const [dompetData, setDompetData] = useState(defaultDompet);
  const [historyList, setHistoryList] = useState([]);
  
  const [formData, setFormData] = useState({ tanggal: new Date().toISOString().split('T')[0], transaksi: '', pendapatan: '' });
  const [calculatedData, setCalculatedData] = useState(null);
  
  const [gajiForm, setGajiForm] = useState({ nama: '', tanggal: new Date().toISOString().split('T')[0], pokok: 0, bonus: 0, lembur: 0 });

  // Load from Local Storage on Mount + Migration safeguard
  useEffect(() => {
    const savedHistory = localStorage.getItem('keuangan_history');
    const savedHpp = localStorage.getItem('keuangan_hpp');
    const savedDompet = localStorage.getItem('keuangan_dompet');
    
    if (savedHistory) setHistoryList(JSON.parse(savedHistory));
    if (savedDompet) setDompetData(JSON.parse(savedDompet));
    
    if (savedHpp) {
      let parsed = JSON.parse(savedHpp);
      if (!parsed.bahan) {
        parsed.bahan = defaultHPP.bahan;
        delete parsed.odeng;
      }
      
      // Auto-update gajiPokok lama (30.000) menjadi (40.000)
      const gpIndex = parsed.operasional?.findIndex(i => i.id === 'gajiPokok');
      if (gpIndex !== -1 && parsed.operasional[gpIndex].value === 30000) {
        parsed.operasional[gpIndex].value = 40000;
      }
      
      setHppConfig(parsed);
      localStorage.setItem('keuangan_hpp', JSON.stringify(parsed));
    } else {
      setHppConfig(defaultHPP);
    }
  }, []);

  // --- ACTIONS: PENGATURAN HPP ---
  const handleUpdateHpp = (category, id, newValue) => {
    const numValue = Number(newValue) || 0;
    const updatedCategory = hppConfig[category].map(item => item.id === id ? { ...item, value: numValue } : item);
    const newConfig = { ...hppConfig, [category]: updatedCategory };
    setHppConfig(newConfig);
    localStorage.setItem('keuangan_hpp', JSON.stringify(newConfig));
  };

  const handleAddHpp = (category) => {
    const name = window.prompt("Masukkan nama komponen/menu baru:");
    if (!name) return;
    const value = window.prompt(`Masukkan Harga Modal (HPP) untuk ${name}:`, "0");
    if (value === null) return;
    
    const newItem = { id: generateId(name), name, value: Number(value) || 0 };
    const newConfig = { ...hppConfig, [category]: [...hppConfig[category], newItem] };
    setHppConfig(newConfig);
    localStorage.setItem('keuangan_hpp', JSON.stringify(newConfig));
    alert(`${name} berhasil ditambahkan!`);
  };

  const handleDeleteHpp = (category, id) => {
    if(!window.confirm("Hapus komponen ini?")) return;
    const newConfig = { ...hppConfig, [category]: hppConfig[category].filter(i => i.id !== id) };
    setHppConfig(newConfig);
    localStorage.setItem('keuangan_hpp', JSON.stringify(newConfig));
  }

  // --- ACTIONS: DOMPET MANUAL ---
  const handleDompetChange = (id, newValue) => {
    const newItems = dompetData.items.map(item => item.id === id ? { ...item, amount: Number(newValue) || 0 } : item);
    setDompetData({ ...dompetData, items: newItems });
  };

  const handleAddDompetItem = () => {
    const name = window.prompt("Nama Dompet/Kas Baru:");
    if (!name) return;
    const newItem = { id: generateId(name), name: name.toUpperCase(), amount: 0 };
    setDompetData({ ...dompetData, items: [...dompetData.items, newItem] });
  };

  const handleSaveDompet = () => {
    localStorage.setItem('keuangan_dompet', JSON.stringify(dompetData));
    alert('Data dompet berhasil diperbarui & disimpan!');
  };

  const totalDompet = dompetData.items.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  // --- ACTIONS: KALKULATOR UTAMA ---
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const getHppValue = (cat, id) => Number(hppConfig[cat].find(i => i.id === id)?.value || 0);

  const calculateResult = () => {
    const val = (k) => Number(formData[k]) || 0;
    const trx = val('transaksi');
    const omzet = val('pendapatan');

    // Komponen Operasional
    const cup = trx * getHppValue('operasional', 'cup');
    const perlengkapan = trx * getHppValue('operasional', 'perlengkapan');
    const bumbu = trx * getHppValue('operasional', 'bumbu');
    
    // --- KOMPONEN GAJI (ATURAN BARU) ---
    const porsiGajiPokokDasar = getHppValue('operasional', 'gajiPokok');
    let gajiPokokDisesuaikan = porsiGajiPokokDasar;
    let porsiGajiBonus = 0;
    let potonganGaji = 0;

    // 1. Bonus jika transaksi > 40
    if (trx > 40) {
      porsiGajiBonus = omzet * (getHppValue('operasional', 'gajiBonus') / 100);
    }
    // 2. Pemotongan 5% jika pendapatan < 50.000
    if (omzet > 0 && omzet < 50000) {
      potonganGaji = porsiGajiPokokDasar * 0.05;
      gajiPokokDisesuaikan = porsiGajiPokokDasar - potonganGaji;
    }

    const gaji = gajiPokokDisesuaikan + porsiGajiBonus;

    // Komponen Frozen & Custom
    const frozenCost = hppConfig.frozen.reduce((acc, item) => acc + (val(item.id) * item.value), 0);
    const customCost = hppConfig.custom.reduce((acc, item) => acc + (val(item.id) * item.value), 0);

    // Komponen Resep Bahan 
    const totalTusukOdeng = val('odeng') + val('toppokiOdeng') + (val('toppokiKeju') * 2) + (val('toppokiCreamy') * 2);
    const odengCost = totalTusukOdeng * getHppValue('bahan', 'odeng');

    const totalPorsiToppoki = val('toppoki') + val('toppokiOdeng') + val('toppokiKeju') + val('toppokiCreamy');
    const toppokiCost = totalPorsiToppoki * getHppValue('bahan', 'toppoki');

    const kejuCost = val('toppokiKeju') * getHppValue('bahan', 'keju');
    const creamerCost = val('toppokiCreamy') * getHppValue('bahan', 'creamer');

    const totalBiaya = cup + frozenCost + odengCost + toppokiCost + kejuCost + creamerCost + customCost + perlengkapan + bumbu + gaji;

    // --- SISA AWAL & TABUNGAN (ATURAN BARU 50:50) ---
    const sisaAwal = omzet - totalBiaya;
    let tabungan = 0;
    
    // Tabungan diambil 50% / bagi 2 dari sisa awal
    if (sisaAwal > 0) {
      tabungan = sisaAwal / 2;
    }

    // Setengahnya masuk ke kas (kembalian)
    const sisaKas = sisaAwal - tabungan;

    return {
      pendapatan: omzet, transaksi: trx,
      cup, frozenCost, odengCost, toppokiCost, kejuCost, creamerCost, customCost, perlengkapan, bumbu, gaji, totalBiaya,
      sisaAwal, tabungan, sisaKas,
      gajiRincian: { pokok: gajiPokokDisesuaikan, bonus: porsiGajiBonus, potongan: potonganGaji }
    };
  };

  const handleHitung = () => {
    const res = calculateResult();
    setCalculatedData({ id: Date.now().toString(), date: formData.tanggal, ...res, inputs: formData });
    setActiveTab('hasil');
  };

  const handleSimpanHarian = () => {
    const res = calculateResult();
    const record = { id: Date.now().toString(), tanggal: formData.tanggal, inputs: { ...formData }, results: res };
    const newHistory = [record, ...historyList.filter(h => h.tanggal !== record.tanggal)].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
    
    setHistoryList(newHistory);
    localStorage.setItem('keuangan_history', JSON.stringify(newHistory));
    setCalculatedData({ date: formData.tanggal, ...res, id: record.id });
    setActiveTab('hasil');
    alert('Data harian berhasil disimpan!');
  };

  const shareHarianWA = () => {
    if(!calculatedData) return;
    const txtGajiDipotong = calculatedData.gajiRincian?.potongan > 0 ? `   *(Ada potongan 5% krn omzet < 50rb)*\n` : '';
    const txtGajiBonus = calculatedData.gajiRincian?.bonus > 0 ? `   *(Ada bonus 5% krn trx > 40)*\n` : '';

    const text = `*Laporan Keuangan: ${formatDate(calculatedData.date)}*\n\n` +
      `Omzet: ${formatRp(calculatedData.pendapatan)}\n` +
      `Transaksi: ${calculatedData.transaksi} Orang\n\n` +
      `*Rincian Potongan Biaya:*\n` +
      `1. Cup/Kemasan: ${formatRp(calculatedData.cup)}\n` +
      `2. Frozen Food: ${formatRp(calculatedData.frozenCost)}\n` +
      `3. Bahan Odeng: ${formatRp(calculatedData.odengCost)}\n` +
      `4. Bahan Toppoki: ${formatRp(calculatedData.toppokiCost)}\n` +
      `5. Keju: ${formatRp(calculatedData.kejuCost)}\n` +
      `6. Perlengkapan: ${formatRp(calculatedData.perlengkapan)}\n` +
      `7. Bumbu: ${formatRp(calculatedData.bumbu)}\n` +
      `8. Gaji Pegawai: ${formatRp(calculatedData.gaji)}\n` + txtGajiDipotong + txtGajiBonus +
      `9. Tabungan (50%): ${formatRp(calculatedData.tabungan)}\n\n` +
      `*Sisa Awal: ${formatRp(calculatedData.sisaAwal)}*\n` +
      `*SISA KAS BERSIH (50%): ${formatRp(calculatedData.sisaKas)}*`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  // --- ACTIONS: SLIP GAJI ---
  const totalGaji = Number(gajiForm.pokok) + Number(gajiForm.bonus) + Number(gajiForm.lembur);
  
  const handleLoadHistoryGaji = (e) => {
    const recordId = e.target.value;
    if(!recordId) return;
    const record = historyList.find(h => h.id === recordId);
    if(record) {
      setGajiForm({
        ...gajiForm,
        tanggal: record.tanggal,
        pokok: record.results.gajiRincian?.pokok || 40000,
        bonus: record.results.gajiRincian?.bonus || 0
      });
    }
  };

  const shareGajiWA = () => {
    const text = `*SLIP GAJI KARYAWAN*\n\n` +
      `Nama: ${gajiForm.nama || 'Karyawan'}\n` +
      `Tanggal: ${formatDate(gajiForm.tanggal)}\n\n` +
      `*Rincian Pendapatan:*\n` +
      `- Gaji Pokok: ${formatRp(gajiForm.pokok)}\n` +
      `- Bonus Omzet: ${formatRp(gajiForm.bonus)}\n` +
      `- Uang Lembur: ${formatRp(gajiForm.lembur)}\n\n` +
      `*TOTAL DITERIMA: ${formatRp(totalGaji)}*`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  // --- RENDER HELPERS ---
  const renderDynamicInputs = (categoryArray) => {
    if(categoryArray.length === 0) return null;
    return (
      <div className="grid grid-cols-2 gap-3">
        {categoryArray.map(item => (
          <InputField key={item.id} label={item.name} name={item.id} value={formData[item.id] || ''} onChange={handleInputChange} />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center font-sans">
      <div className="w-full max-w-md bg-gray-50 min-h-screen flex flex-col relative pb-20 shadow-xl">
        
        {/* Header */}
        <header className="bg-orange-600 text-white p-4 sticky top-0 z-10 shadow-md">
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            {activeTab === 'input' && 'Kalkulator Harian'}
            {activeTab === 'hasil' && 'Hasil Perhitungan'}
            {activeTab === 'dompet' && 'Brankas & Dompet'}
            {activeTab === 'gaji' && 'Slip Gaji Karyawan'}
            {activeTab === 'riwayat' && 'Riwayat Data'}
            {activeTab === 'pengaturan' && 'Pengaturan HPP'}
          </h1>
        </header>

        <div className="p-4 flex-1 overflow-y-auto">
          
          {/* ================= TAB: INPUT ================= */}
          {activeTab === 'input' && (
            <div className="animate-in fade-in slide-in-from-bottom-4">
              <InputGroup title="Informasi Umum">
                <InputField label="Tanggal" name="tanggal" type="date" value={formData.tanggal} onChange={handleInputChange} />
                <div className="grid grid-cols-2 gap-3">
                  <InputField label="Jml Transaksi (Orang)" name="transaksi" value={formData.transaksi} onChange={handleInputChange} />
                  <InputField label="Pendapatan (Rp)" name="pendapatan" addon="Rp" value={formData.pendapatan} onChange={handleInputChange} />
                </div>
              </InputGroup>

              <InputGroup title="Item Frozen Food Terjual">
                {renderDynamicInputs(hppConfig.frozen)}
              </InputGroup>

              <InputGroup title="Item Odeng & Toppoki Terjual">
                <div className="grid grid-cols-2 gap-3">
                  <InputField label="Odeng Biasa" name="odeng" value={formData.odeng || ''} onChange={handleInputChange} />
                  <InputField label="Toppoki Ori" name="toppoki" value={formData.toppoki || ''} onChange={handleInputChange} />
                  <InputField label="Toppoki Odeng" name="toppokiOdeng" value={formData.toppokiOdeng || ''} onChange={handleInputChange} />
                  <InputField label="Toppoki Keju" name="toppokiKeju" value={formData.toppokiKeju || ''} onChange={handleInputChange} />
                  <InputField label="Toppoki Creamy" name="toppokiCreamy" value={formData.toppokiCreamy || ''} onChange={handleInputChange} />
                </div>
              </InputGroup>

              {hppConfig.custom.length > 0 && (
                <InputGroup title="Komponen Lainnya (Custom)">
                  {renderDynamicInputs(hppConfig.custom)}
                </InputGroup>
              )}

              <div className="grid grid-cols-2 gap-3 mt-6">
                <button onClick={handleHitung} className="bg-orange-100 text-orange-700 p-3 rounded-xl font-bold flex justify-center items-center gap-2 active:bg-orange-200">
                  <Calculator size={20} /> Hitung
                </button>
                <button onClick={handleSimpanHarian} className="bg-orange-600 text-white p-3 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-orange-200">
                  <Save size={20} /> Simpan
                </button>
              </div>
            </div>
          )}

          {/* ================= TAB: HASIL ================= */}
          {activeTab === 'hasil' && calculatedData && (
            <div className="space-y-4 animate-in fade-in zoom-in-95">
              <button onClick={() => setActiveTab('input')} className="text-gray-500 bg-white px-3 py-2 rounded-lg shadow-sm flex items-center gap-1 text-sm font-medium border border-gray-200">
                <ArrowLeft size={16} /> Kembali ke Edit
              </button>

              <div className="bg-orange-600 text-white rounded-2xl p-6 shadow-lg relative overflow-hidden">
                <Wallet size={80} className="absolute top-0 right-0 p-4 opacity-20" />
                <p className="text-orange-100 text-sm font-medium mb-1 relative z-10">SISA KAS BERSIH (50%)</p>
                <h2 className="text-4xl font-bold tracking-tight relative z-10">{formatRp(calculatedData.sisaKas)}</h2>
                <div className="mt-4 pt-4 border-t border-orange-400/50 flex justify-between relative z-10">
                  <div>
                    <p className="text-xs text-orange-200">Pendapatan</p>
                    <p className="font-semibold">{formatRp(calculatedData.pendapatan)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                  <h3 className="font-bold text-gray-800">Rincian Potongan Biaya</h3>
                </div>
                
                <div className="p-4 space-y-3">
                  {/* KOMPONEN EXCEL 1-7 */}
                  {[
                    { label: '1. Cup & Kemasan', value: calculatedData.cup },
                    { label: '2. Frozen Food (HPP)', value: calculatedData.frozenCost },
                    { label: '3. Odeng (Bahan)', value: calculatedData.odengCost },
                    { label: '4. Toppoki (Bahan)', value: calculatedData.toppokiCost },
                    { label: '5. Keju', value: calculatedData.kejuCost },
                    { label: '6. Perlengkapan', value: calculatedData.perlengkapan },
                    { label: '7. Bumbu', value: calculatedData.bumbu },
                  ].map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">{item.label}</span>
                      <span className="font-medium text-red-500">- {formatRp(item.value)}</span>
                    </div>
                  ))}

                  {/* ITEM 8 (GAJI DENGAN RINCIAN) */}
                  <div className="text-sm border-l-2 border-orange-300 pl-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-700 font-medium">8. Gaji Karyawan</span>
                      <span className="font-bold text-red-500">- {formatRp(calculatedData.gaji)}</span>
                    </div>
                    {calculatedData.gajiRincian?.potongan > 0 && (
                      <div className="text-[10px] text-red-400 mt-0.5">*Dipotong 5% (Omzet &lt; 50rb)</div>
                    )}
                    {calculatedData.gajiRincian?.bonus > 0 && (
                      <div className="text-[10px] text-green-500 mt-0.5">*Bonus 5% Omzet (Trx &gt; 40)</div>
                    )}
                  </div>

                  {/* Tambahan Opsional */}
                  {calculatedData.creamerCost > 0 && (
                     <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">-- Creamer (Opsional)</span>
                        <span className="font-medium text-red-500">- {formatRp(calculatedData.creamerCost)}</span>
                     </div>
                  )}
                  {calculatedData.customCost > 0 && (
                     <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">-- Komponen Tambahan</span>
                        <span className="font-medium text-red-500">- {formatRp(calculatedData.customCost)}</span>
                     </div>
                  )}

                  <div className="pt-3 border-t border-dashed border-gray-300 flex justify-between items-center font-bold">
                    <span className="text-gray-800">Sisa Awal</span>
                    <span className="text-gray-900">{formatRp(calculatedData.sisaAwal)}</span>
                  </div>

                  {/* Item Ke-9 (Tabungan 50%) */}
                  <div className="flex justify-between items-center text-sm font-bold text-blue-700 bg-blue-50 p-2 rounded mt-2">
                    <span>9. Tabungan (50% Sisa Awal)</span>
                    <span>- {formatRp(calculatedData.tabungan)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button onClick={shareHarianWA} className="bg-green-500 text-white p-3 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-green-200">
                  <Share2 size={20} /> Kirim ke WA
                </button>
                <button onClick={handleSimpanHarian} className="bg-orange-600 text-white p-3 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-orange-200">
                  <Save size={20} /> Simpan Data
                </button>
              </div>
            </div>
          )}

          {/* ================= TAB: DOMPET ================= */}
          {activeTab === 'dompet' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-2xl p-6 shadow-lg">
                <p className="text-green-100 text-sm font-medium">Total Uang Dompet & Kas</p>
                <h2 className="text-3xl font-bold mt-1">{formatRp(totalDompet)}</h2>
              </div>

              <InputGroup 
                title="Rincian Pos Dompet" 
                actionBtn={<button onClick={handleAddDompetItem} className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded flex items-center"><Plus size={14}/> Tambah</button>}
              >
                <div className="grid grid-cols-2 gap-3">
                  {dompetData.items.map(item => (
                    <InputField 
                      key={item.id} label={item.name} value={item.amount} 
                      onChange={(e) => handleDompetChange(item.id, e.target.value)} 
                    />
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Catatan Dompet</label>
                  <textarea 
                    value={dompetData.note} onChange={(e) => setDompetData({...dompetData, note: e.target.value})}
                    className="w-full rounded-lg border-gray-300 bg-gray-50 p-2 text-sm focus:ring-orange-500 focus:border-orange-500" rows="3"
                  ></textarea>
                </div>
                <button onClick={handleSaveDompet} className="w-full mt-3 bg-green-600 text-white p-3 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg">
                  <Save size={20} /> Update Manual Dompet
                </button>
              </InputGroup>
            </div>
          )}

          {/* ================= TAB: GAJI ================= */}
          {activeTab === 'gaji' && (
            <div className="space-y-4 animate-in fade-in">
              <InputGroup title="Form Slip Gaji">
                {historyList.length > 0 && (
                  <div className="mb-4 bg-orange-50 p-3 rounded-lg border border-orange-100">
                    <label className="block text-xs font-semibold text-orange-700 mb-1">Ambil Auto-Bonus dari Riwayat:</label>
                    <select onChange={handleLoadHistoryGaji} className="w-full text-sm p-2 rounded border border-orange-200 bg-white">
                      <option value="">-- Pilih Tanggal Harian --</option>
                      {historyList.map(h => (
                        <option key={h.id} value={h.id}>{formatDate(h.tanggal)} (Bonus: {formatRp(h.results.gajiRincian?.bonus)})</option>
                      ))}
                    </select>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <InputField label="Nama Karyawan" name="nama" type="text" value={gajiForm.nama} onChange={(e)=>setGajiForm({...gajiForm, nama: e.target.value})} />
                  <InputField label="Tanggal Gajian" name="tanggal" type="date" value={gajiForm.tanggal} onChange={(e)=>setGajiForm({...gajiForm, tanggal: e.target.value})} />
                </div>
                <InputField label="Gaji Pokok" addon="Rp" value={gajiForm.pokok} onChange={(e)=>setGajiForm({...gajiForm, pokok: e.target.value})} />
                <InputField label="Bonus Omzet" addon="Rp" value={gajiForm.bonus} onChange={(e)=>setGajiForm({...gajiForm, bonus: e.target.value})} />
                <InputField label="Uang Lembur" addon="Rp" value={gajiForm.lembur} onChange={(e)=>setGajiForm({...gajiForm, lembur: e.target.value})} />
              </InputGroup>

              {/* Preview Slip */}
              <div className="bg-white p-5 rounded-lg shadow-md border-t-8 border-orange-500 font-mono text-sm relative">
                <div className="text-center mb-4 border-b border-dashed border-gray-300 pb-3">
                  <h3 className="font-bold text-lg">SLIP GAJI KARYAWAN</h3>
                  <p className="text-gray-500 text-xs">Usaha Jajanan & Odeng</p>
                </div>
                <div className="grid grid-cols-3 mb-1"><span className="text-gray-600">Nama</span><span className="col-span-2 font-bold">: {gajiForm.nama || '-'}</span></div>
                <div className="grid grid-cols-3 mb-4"><span className="text-gray-600">Tanggal</span><span className="col-span-2 font-bold">: {formatDate(gajiForm.tanggal)}</span></div>
                
                <div className="bg-gray-50 p-2 font-bold mb-2 text-xs">RINCIAN PENDAPATAN</div>
                <div className="flex justify-between mb-1"><span>Gaji Pokok</span><span>{formatRp(gajiForm.pokok)}</span></div>
                <div className="flex justify-between mb-1"><span>Bonus</span><span>{formatRp(gajiForm.bonus)}</span></div>
                <div className="flex justify-between mb-3"><span>Uang Lembur</span><span>{formatRp(gajiForm.lembur)}</span></div>
                
                <div className="flex justify-between pt-3 border-t border-dashed border-gray-400 font-bold text-base">
                  <span>TOTAL</span>
                  <span>{formatRp(totalGaji)}</span>
                </div>
                
                <button onClick={shareGajiWA} className="w-full mt-6 bg-green-500 text-white p-3 rounded-lg font-bold flex justify-center items-center gap-2">
                  <Share2 size={18} /> Kirim Slip ke WA
                </button>
              </div>
            </div>
          )}

          {/* ================= TAB: PENGATURAN HPP ================= */}
          {activeTab === 'pengaturan' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm mb-2 flex gap-2">
                <Settings className="shrink-0" size={20} />
                <p>Edit nilai HPP / harga modal disini. Perubahan otomatis mempengaruhi hitungan kalkulator.</p>
              </div>

              {[
                { title: 'Biaya Operasional Tetap', key: 'operasional' },
                { title: 'HPP Frozen Food', key: 'frozen', canAdd: true },
                { title: 'HPP Bahan Odeng & Toppoki', key: 'bahan', canAdd: false },
                { title: 'Menu Custom Lainnya', key: 'custom', canAdd: true }
              ].map(section => (
                <InputGroup 
                  key={section.key} 
                  title={section.title}
                  actionBtn={section.canAdd ? <button onClick={() => handleAddHpp(section.key)} className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded flex items-center"><Plus size={14}/> Tambah</button> : null}
                >
                  <div className="space-y-2">
                    {hppConfig[section.key].length === 0 && <p className="text-gray-400 text-sm italic">Belum ada komponen.</p>}
                    {hppConfig[section.key].map(item => (
                      <div key={item.id} className="flex gap-2 items-center bg-gray-50 p-2 rounded border border-gray-100">
                        <span className="flex-1 text-sm font-medium text-gray-700 truncate">{item.name}</span>
                        <input 
                          type="number" 
                          className="w-24 p-1.5 text-sm rounded border border-gray-300 focus:ring-orange-500"
                          value={item.value}
                          onChange={(e) => handleUpdateHpp(section.key, item.id, e.target.value)}
                        />
                        {section.canAdd && (
                          <button onClick={() => handleDeleteHpp(section.key, item.id)} className="p-1 text-red-400 hover:text-red-600"><Trash2 size={16}/></button>
                        )}
                      </div>
                    ))}
                  </div>
                </InputGroup>
              ))}
            </div>
          )}

          {/* ================= TAB: RIWAYAT ================= */}
          {activeTab === 'riwayat' && (
             <div className="space-y-3 animate-in fade-in">
                {historyList.length === 0 ? (
                  <div className="text-center text-gray-500 py-10">Belum ada riwayat tersimpan.</div>
                ) : historyList.map((item) => (
                  <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-gray-800">{formatDate(item.tanggal)}</p>
                        <p className="text-xs text-gray-500">Omzet: {formatRp(item.results.pendapatan)}</p>
                      </div>
                      <button onClick={() => setHistoryList(historyList.filter(i => i.id !== item.id))} className="text-red-400 p-1"><Trash2 size={18} /></button>
                    </div>
                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-50">
                      <div>
                        <p className="text-xs text-gray-500">Sisa Kas Bersih</p>
                        <p className="font-bold text-green-600">{formatRp(item.results.sisaKas)}</p>
                      </div>
                      <button onClick={() => { setCalculatedData(item.results); setActiveTab('hasil'); }} className="bg-orange-50 text-orange-600 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1">
                        Detail <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                ))}
             </div>
          )}

        </div>

        {/* --- BOTTOM NAVIGATION (5 TABS) --- */}
        <nav className="bg-white border-t border-gray-200 absolute bottom-0 w-full flex justify-between px-2 pb-4 pt-2 shadow-[0_-5px_15px_-10px_rgba(0,0,0,0.1)]">
          <button onClick={() => setActiveTab('input')} className={`flex flex-col items-center flex-1 py-1 ${activeTab==='input'||activeTab==='hasil' ? 'text-orange-600' : 'text-gray-400'}`}>
            <Calculator size={22} className={activeTab==='input' ? 'animate-bounce' : ''} />
            <span className="text-[9px] font-bold mt-1 uppercase">Hitung</span>
          </button>
          <button onClick={() => setActiveTab('dompet')} className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'dompet' ? 'text-orange-600' : 'text-gray-400'}`}>
            <Wallet size={22} />
            <span className="text-[9px] font-bold mt-1 uppercase">Dompet</span>
          </button>
          <button onClick={() => setActiveTab('gaji')} className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'gaji' ? 'text-orange-600' : 'text-gray-400'}`}>
            <Receipt size={22} />
            <span className="text-[9px] font-bold mt-1 uppercase">Gaji</span>
          </button>
          <button onClick={() => setActiveTab('riwayat')} className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'riwayat' ? 'text-orange-600' : 'text-gray-400'}`}>
            <History size={22} />
            <span className="text-[9px] font-bold mt-1 uppercase">Riwayat</span>
          </button>
          <button onClick={() => setActiveTab('pengaturan')} className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'pengaturan' ? 'text-orange-600' : 'text-gray-400'}`}>
            <Settings size={22} />
            <span className="text-[9px] font-bold mt-1 uppercase">HPP</span>
          </button>
        </nav>

      </div>
    </div>
  );
}