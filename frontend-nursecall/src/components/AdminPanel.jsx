import { useState, useEffect } from 'react';

export default function AdminPanel({ token }) {
  const [rooms, setRooms] = useState([]);
  const [callTypes, setCallTypes] = useState([]);
  const [devices, setDevices] = useState([]);

  const [newRoom, setNewRoom] = useState('');
  const [newRoomLocation, setNewRoomLocation] = useState('');

  // Call Type states
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypePriority, setNewTypePriority] = useState(1);
  const [newTypeColor, setNewTypeColor] = useState('blue');

  // Device states
  const [newDeviceCode, setNewDeviceCode] = useState('');
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceType, setNewDeviceType] = useState('CALL_POINT');
  const [newDeviceIp, setNewDeviceIp] = useState('');
  const [newDeviceChannel, setNewDeviceChannel] = useState('');
  const [newDeviceRoomId, setNewDeviceRoomId] = useState('');

  const deviceTypes = [
    'CALL_POINT',
    'EMERGENCY_BUTTON',
    'PAGING_GATEWAY',
    'ANDROID_SERVICE',
    'EMAIL_SERVICE',
    'BROADCAST_SERVICE',
    'DASHBOARD_DISPLAY',
    'THIRD_PARTY_SERVER'
  ];

  const fetchData = async () => {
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

      if (roomsData.length > 0 && !newDeviceRoomId) {
        setNewDeviceRoomId(roomsData[0].id);
      }
    } catch (err) {
      console.error("Gagal memuat master data admin", err);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleAddRoom = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5001/rooms', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newRoom, location: newRoomLocation })
      });
      if (res.ok) {
        setNewRoom('');
        setNewRoomLocation('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddCallType = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5001/call-types', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newTypeName, 
          priority: parseInt(newTypePriority), 
          color: newTypeColor 
        })
      });
      if (res.ok) {
        setNewTypeName('');
        setNewTypePriority(1);
        setNewTypeColor('blue');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddDevice = async (e) => {
    e.preventDefault();
    try {
      const selectedRoom = rooms.find(r => r.id === parseInt(newDeviceRoomId));
      const res = await fetch('http://localhost:5001/devices', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newDeviceCode,
          name: newDeviceName,
          type: newDeviceType,
          ipAddress: newDeviceIp || null,
          integrationChannel: newDeviceChannel || null,
          room: selectedRoom,
          active: true
        })
      });
      if (res.ok) {
        setNewDeviceCode('');
        setNewDeviceName('');
        setNewDeviceIp('');
        setNewDeviceChannel('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight font-display">Registri & Master Data</h2>
        <p className="text-gray-400 text-sm">Kelola ruangan rumah sakit, kategori panggilan alaram, dan registrasi perangkat keras</p>
      </div>
      
      <div className="grid md:grid-cols-3 gap-6">
        {/* Manage Rooms */}
        <div className="glass-card p-6 rounded-2xl border border-white/5 flex flex-col justify-between h-fit">
          <div>
            <h3 className="text-lg font-bold text-white font-display mb-4 border-b border-white/5 pb-2">Kelola Ruangan</h3>
            <form onSubmit={handleAddRoom} className="space-y-4 mb-6">
              <div>
                <input 
                  type="text" 
                  placeholder="Kamar (e.g. Kamar Mawar 101)" 
                  value={newRoom} 
                  onChange={e => setNewRoom(e.target.value)} 
                  required 
                  className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                />
              </div>
              <div>
                <input 
                  type="text" 
                  placeholder="Lokasi (e.g. Lantai 1, Gedung B)" 
                  value={newRoomLocation} 
                  onChange={e => setNewRoomLocation(e.target.value)} 
                  required 
                  className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                />
              </div>
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl p-2.5 font-bold text-xs shadow-md transition-all active:scale-[0.98]">
                Tambah Ruangan
              </button>
            </form>
          </div>
          
          <div className="border-t border-white/5 pt-4">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-2">Terdaftar ({rooms.length})</span>
            <ul className="divide-y divide-white/5 max-h-[200px] overflow-y-auto pr-1 text-xs">
              {rooms.map(r => (
                <li key={r.id} className="py-2.5 flex justify-between items-center">
                  <span className="font-semibold text-gray-200">{r.name}</span>
                  <span className="text-gray-500 text-[10px]">{r.location}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Manage Call Types */}
        <div className="glass-card p-6 rounded-2xl border border-white/5 flex flex-col justify-between h-fit">
          <div>
            <h3 className="text-lg font-bold text-white font-display mb-4 border-b border-white/5 pb-2">Kategori Panggilan</h3>
            <form onSubmit={handleAddCallType} className="space-y-4 mb-6">
              <div>
                <input 
                  type="text" 
                  placeholder="Nama Kategori (e.g. Bed Call)" 
                  value={newTypeName} 
                  onChange={e => setNewTypeName(e.target.value)} 
                  required 
                  className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input 
                    type="number" 
                    placeholder="Prioritas (1-10)" 
                    value={newTypePriority} 
                    onChange={e => setNewTypePriority(e.target.value)} 
                    required 
                    min="1" 
                    max="10" 
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                  />
                </div>
                <div>
                  <select 
                    value={newTypeColor} 
                    onChange={e => setNewTypeColor(e.target.value)} 
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none cursor-pointer"
                  >
                    <option value="blue" className="bg-[#0f172a] text-blue-400 font-bold">Blue (Normal)</option>
                    <option value="yellow" className="bg-[#0f172a] text-yellow-400 font-bold">Yellow (Medium)</option>
                    <option value="red" className="bg-[#0f172a] text-red-400 font-bold">Red (Critical)</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl p-2.5 font-bold text-xs shadow-md transition-all active:scale-[0.98]">
                Tambah Kategori
              </button>
            </form>
          </div>
          
          <div className="border-t border-white/5 pt-4">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-2">Terdaftar ({callTypes.length})</span>
            <ul className="divide-y divide-white/5 max-h-[200px] overflow-y-auto pr-1 text-xs">
              {callTypes.map(c => {
                const badgeColor = c.priority >= 8 ? 'text-red-400 bg-red-500/10' : c.priority >= 5 ? 'text-yellow-400 bg-yellow-500/10' : 'text-blue-400 bg-blue-500/10';
                return (
                  <li key={c.id} className="py-2.5 flex justify-between items-center">
                    <span className="font-semibold text-gray-200">{c.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${badgeColor}`}>
                      Prioritas: {c.priority}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Manage Devices */}
        <div className="glass-card p-6 rounded-2xl border border-white/5 flex flex-col justify-between h-fit">
          <div>
            <h3 className="text-lg font-bold text-white font-display mb-4 border-b border-white/5 pb-2">Registrasi Perangkat</h3>
            <form onSubmit={handleAddDevice} className="space-y-4 mb-6">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input 
                    type="text" 
                    placeholder="Kode Perangkat" 
                    value={newDeviceCode} 
                    onChange={e => setNewDeviceCode(e.target.value)} 
                    required 
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                  />
                </div>
                <div>
                  <input 
                    type="text" 
                    placeholder="Nama Perangkat" 
                    value={newDeviceName} 
                    onChange={e => setNewDeviceName(e.target.value)} 
                    required 
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <select 
                    value={newDeviceType} 
                    onChange={e => setNewDeviceType(e.target.value)} 
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none cursor-pointer"
                  >
                    {deviceTypes.map(t => (
                      <option key={t} value={t} className="bg-[#0f172a] text-white text-xs">{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <select 
                    value={newDeviceRoomId} 
                    onChange={e => setNewDeviceRoomId(e.target.value)} 
                    required
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none cursor-pointer"
                  >
                    <option value="" disabled>-- Pilih Ruang --</option>
                    {rooms.map(r => (
                      <option key={r.id} value={r.id} className="bg-[#0f172a] text-white text-xs">{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input 
                    type="text" 
                    placeholder="IP Address (e.g. 192.168.1.50)" 
                    value={newDeviceIp} 
                    onChange={e => setNewDeviceIp(e.target.value)} 
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                  />
                </div>
                <div>
                  <input 
                    type="text" 
                    placeholder="Channel Integrasi (e.g. rabbitmq)" 
                    value={newDeviceChannel} 
                    onChange={e => setNewDeviceChannel(e.target.value)} 
                    className="w-full glass-input rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-blue-500" 
                  />
                </div>
              </div>

              <button type="submit" disabled={rooms.length === 0} className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl p-2.5 font-bold text-xs shadow-md transition-all active:scale-[0.98] disabled:opacity-50">
                Tambah Perangkat
              </button>
            </form>
          </div>
          
          <div className="border-t border-white/5 pt-4">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-2">Terdaftar ({devices.length})</span>
            <ul className="divide-y divide-white/5 max-h-[140px] overflow-y-auto pr-1 text-xs">
              {devices.map(d => (
                <li key={d.id} className="py-2.5 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="font-semibold text-gray-200">{d.name} ({d.code})</span>
                    <span className="text-[9px] text-gray-500 font-mono">{d.type} {d.room ? `• ${d.room.name}` : ''}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase ${d.active ? 'text-emerald-400 bg-emerald-500/10' : 'text-gray-500 bg-gray-800'}`}>
                    {d.active ? 'Aktif' : 'Non-aktif'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
