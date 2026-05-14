import { useState, useEffect } from 'react';

export default function CreateCall({ token, setActiveTab }) {
  const [roomId, setRoomId] = useState('');
  const [callTypeId, setCallTypeId] = useState('');
  const [sourceDeviceId, setSourceDeviceId] = useState('');
  const [notes, setNotes] = useState('');

  const [rooms, setRooms] = useState([]);
  const [callTypes, setCallTypes] = useState([]);
  const [devices, setDevices] = useState([]);
  const [filteredDevices, setFilteredDevices] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const resRooms = await fetch('http://localhost:5001/rooms', { headers: { 'Authorization': `Bearer ${token}` } });
        const resTypes = await fetch('http://localhost:5001/call-types', { headers: { 'Authorization': `Bearer ${token}` } });
        const resDevices = await fetch('http://localhost:5001/devices', { headers: { 'Authorization': `Bearer ${token}` } });

        const roomsData = await resRooms.json();
        const typesData = await resTypes.json();
        const devicesData = await resDevices.json();

        setRooms(roomsData);
        setCallTypes(typesData);
        setDevices(devicesData);

        if (roomsData.length > 0) setRoomId(roomsData[0].id);
        if (typesData.length > 0) setCallTypeId(typesData[0].id);
      } catch (err) {
        console.error("Gagal memuat master data simulasi", err);
      }
    };
    fetchMasterData();
  }, [token]);

  // Filter devices that belong to the selected room
  useEffect(() => {
    if (roomId) {
      const filtered = devices.filter(d => d.active && d.room && d.room.id === parseInt(roomId));
      setFilteredDevices(filtered);
      setSourceDeviceId(''); // Reset selection
    } else {
      setFilteredDevices([]);
    }
  }, [roomId, devices]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload = { 
        roomId: parseInt(roomId), 
        callTypeId: parseInt(callTypeId),
        notes: notes.trim() || null
      };

      if (sourceDeviceId) {
        payload.sourceDeviceId = parseInt(sourceDeviceId);
      }

      const res = await fetch('http://localhost:5001/calls', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Gagal memicu panggilan alaram.');
      
      setActiveTab('dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-white font-display">Simulasi Panggilan</h2>
        <p className="text-gray-400 text-sm">Simulasikan pemicu alaram dari kamar pasien atau tombol darurat</p>
      </div>

      <div className="glass-card p-6 rounded-2xl border border-white/5 relative overflow-hidden">
        {/* Decorative corner lights */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl"></div>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 text-sm font-semibold">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">Pilih Ruangan</label>
              <select 
                value={roomId}
                onChange={e => setRoomId(e.target.value)}
                className="w-full glass-input rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none text-white text-sm cursor-pointer"
                required
              >
                <option value="" disabled>-- Pilih Ruangan --</option>
                {rooms.map(r => (
                  <option key={r.id} value={r.id} className="bg-[#0f172a] text-white">
                    {r.name} ({r.location})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">Jenis Panggilan</label>
              <select 
                value={callTypeId}
                onChange={e => setCallTypeId(e.target.value)}
                className="w-full glass-input rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none text-white text-sm cursor-pointer"
                required
              >
                <option value="" disabled>-- Pilih Jenis --</option>
                {callTypes.map(c => {
                  const isHighPriority = c.priority >= 8;
                  return (
                    <option key={c.id} value={c.id} className="bg-[#0f172a] text-white">
                      {c.name} (Prioritas: {c.priority}) {isHighPriority ? ' (Kritis)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Perangkat Fisik Terintegrasi (Opsional)
            </label>
            <select 
              value={sourceDeviceId}
              onChange={e => setSourceDeviceId(e.target.value)}
              className="w-full glass-input rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none text-white text-sm cursor-pointer"
              disabled={filteredDevices.length === 0}
            >
              <option value="">
                {filteredDevices.length === 0 
                  ? '-- Tidak ada perangkat di ruangan ini --' 
                  : '-- Pilih Perangkat Simulasi --'}
              </option>
              {filteredDevices.map(d => (
                <option key={d.id} value={d.id} className="bg-[#0f172a] text-white">
                  [{d.type}] {d.name} ({d.code})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-gray-500 mt-1">
              * Hanya perangkat aktif terdaftar di ruangan terpilih yang ditampilkan.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">Catatan Gejala / Keterangan Tambahan</label>
            <textarea 
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows="3"
              className="w-full glass-input rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none text-white text-sm resize-none"
              placeholder="Contoh: Pasien mengeluh nyeri dada mendadak, butuh tabung oksigen..."
            />
          </div>

          <div className="pt-2">
            <button 
              type="submit" 
              disabled={loading || !roomId || !callTypeId}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 text-sm"
            >
              {loading ? 'Mengirim Panggilan...' : 'AKTIFKAN ALARM DARURAT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
