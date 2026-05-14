import { useState, useEffect } from 'react';

export default function History({ token }) {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCall, setSelectedCall] = useState(null);
  const [events, setEvents] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:5001/calls', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Gagal mengambil data riwayat.');
      const data = await res.json();
      setCalls(data.filter(c => c.status === 'RESOLVED'));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const fetchEvents = async (id) => {
    try {
      const res = await fetch(`http://localhost:5001/calls/${id}/events`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchEvidence = async (id) => {
    try {
      const res = await fetch(`http://localhost:5001/calls/${id}/evidence`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEvidence(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenDetail = (call) => {
    setSelectedCall(call);
    setEvents([]);
    setEvidence([]);
    setIsModalOpen(true);
    fetchEvents(call.id);
    fetchEvidence(call.id);
  };

  const filteredCalls = calls.filter(call => {
    return (
      call.roomName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.callTypeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (call.notes && call.notes.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (call.assignedTo && call.assignedTo.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-white font-display">Riwayat Panggilan</h2>
        <p className="text-gray-400 text-sm">Riwayat alaram yang telah diselesaikan beserta catatan penanganan</p>
      </div>

      <div className="relative">
        <input 
          type="text" 
          placeholder="Cari riwayat berdasarkan ruangan, jenis, catatan atau petugas..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full glass-input rounded-xl py-3 px-4 text-sm outline-none"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-3 text-gray-400 hover:text-white">x</button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-500">Loading...</div>
      ) : error ? (
        <div className="text-red-400 bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-sm font-semibold">{error}</div>
      ) : filteredCalls.length === 0 ? (
        <div className="text-center py-16 glass-card rounded-2xl border border-white/5 text-gray-500 flex flex-col items-center justify-center">
          <p className="font-semibold text-gray-300">Belum ada riwayat tersimpan</p>
          <p className="text-xs text-gray-500 mt-1">Gunakan tab simulasi dan selesaikan beberapa panggilan.</p>
        </div>
      ) : (
        <div className="glass-card rounded-2xl border border-white/5 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs md:text-sm">
              <thead>
                <tr className="bg-slate-900/50 text-gray-400 font-semibold border-b border-white/5">
                  <th className="p-4">Ruangan</th>
                  <th className="p-4">Kategori</th>
                  <th className="p-4">Petugas</th>
                  <th className="p-4">Prioritas</th>
                  <th className="p-4">Diselesaikan Pada</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCalls.map(call => (
                  <tr 
                    key={call.id} 
                    onClick={() => handleOpenDetail(call)}
                    className="hover:bg-white/5 transition-all cursor-pointer"
                  >
                    <td className="p-4 font-bold text-white">{call.roomName}</td>
                    <td className="p-4">
                      <span className="bg-gray-800 text-gray-300 border border-white/5 px-2 py-0.5 rounded text-[10px] font-semibold">
                        {call.callTypeName}
                      </span>
                    </td>
                    <td className="p-4 uppercase font-semibold text-blue-400">{call.assignedTo || 'system'}</td>
                    <td className="p-4 font-bold text-gray-300">{call.priority}</td>
                    <td className="p-4 text-gray-400">
                      {call.resolvedAt ? new Date(call.resolvedAt).toLocaleString() : new Date(call.updatedAt).toLocaleString()}
                    </td>
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={() => handleOpenDetail(call)}
                        className="text-xs text-blue-400 hover:text-blue-300 font-bold border border-blue-400/20 hover:border-blue-400/50 bg-blue-400/5 px-3 py-1.5 rounded-xl transition-all"
                      >
                        Detail & Log
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Call Detail Modal (Backdrop blur) */}
      {isModalOpen && selectedCall && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in overflow-y-auto">
          <div 
            className="w-full max-w-4xl bg-[#0f172a] border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-white/5 flex justify-between items-center bg-[#1e293b]/40 rounded-t-2xl">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Arsip Detail - Selesai</span>
                <h3 className="text-2xl font-bold text-white mt-1 font-display">{selectedCall.roomName}</h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white text-xl transition-all"
              >
                x
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto grid md:grid-cols-2 gap-6">
              {/* Left Column: Call Info & Evidence */}
              <div className="space-y-6">
                <div className="glass-card p-5 rounded-xl border border-white/5 space-y-4">
                  <h4 className="text-sm font-extrabold text-white uppercase tracking-wider border-b border-white/5 pb-2">Informasi Alaram</h4>
                  <div className="grid grid-cols-2 gap-y-3 text-xs">
                    <div>
                      <span className="text-gray-500 block">Kategori</span>
                      <strong className="text-gray-300 text-sm">{selectedCall.callTypeName}</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Prioritas</span>
                      <span className="inline-block bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded font-bold">{selectedCall.priority}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Sumber Perangkat</span>
                      <strong className="text-gray-300">{selectedCall.sourceDeviceName || '-'}</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Tipe Perangkat</span>
                      <span className="font-mono text-gray-400">{selectedCall.sourceDeviceType || '-'}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Diterima Pada</span>
                      <strong className="text-gray-300">{new Date(selectedCall.createdAt).toLocaleString()}</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Ditangani Oleh</span>
                      <strong className="text-emerald-400 uppercase font-semibold">{selectedCall.assignedTo || 'system'}</strong>
                    </div>
                  </div>
                  {selectedCall.notes && (
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                      <span className="text-xs text-gray-500 block mb-1">Catatan Staf/Device:</span>
                      <p className="text-sm text-gray-300 italic">{selectedCall.notes}</p>
                    </div>
                  )}
                </div>

                {/* Evidence Files Block */}
                <div className="glass-card p-5 rounded-xl border border-white/5 space-y-4">
                  <h4 className="text-sm font-extrabold text-white uppercase tracking-wider border-b border-white/5 pb-2">File Bukti & Handover</h4>
                  
                  {evidence.length === 0 ? (
                    <p className="text-xs text-gray-500 italic text-center py-4">Tidak ada file bukti yang terlampir.</p>
                  ) : (
                    <ul className="space-y-2">
                      {evidence.map(file => (
                        <li key={file.id} className="bg-black/25 border border-white/5 p-3 rounded-xl flex items-center justify-between text-xs hover:border-white/10 transition-all">
                          <div className="flex-1 min-w-0 pr-2">
                            <p className="text-gray-300 font-semibold truncate">{file.originalFileName}</p>
                            <p className="text-[10px] text-gray-500">
                              Oleh {file.uploadedBy} • {(file.fileSize / 1024).toFixed(1)} KB
                            </p>
                          </div>
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono">
                            {file.contentType ? file.contentType.split('/')[1] : 'file'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right Column: Audit Timeline */}
              <div className="space-y-4 flex flex-col h-full">
                <h4 className="text-sm font-extrabold text-white uppercase tracking-wider border-b border-white/5 pb-2">Audit Timeline & Log</h4>
                <div className="flex-1 space-y-4 pr-1 overflow-y-auto max-h-[50vh]">
                  {events.length === 0 ? (
                    <p className="text-xs text-gray-500 italic text-center py-8">Memuat audit timeline...</p>
                  ) : (
                    <div className="relative border-l border-white/10 ml-3 pl-4 space-y-6">
                      {events.map(event => (
                        <div key={event.id} className="relative">
                          <span className="absolute -left-[21px] top-0 w-3.5 h-3.5 rounded-full border border-[#0f172a] bg-emerald-500 flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                          </span>
                          
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-gray-300 uppercase text-[10px] tracking-wider bg-gray-800 px-2 py-0.5 rounded border border-white/5">
                                {event.eventType}
                              </span>
                              <span className="text-[10px] text-gray-500">{new Date(event.createdAt).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-gray-400">{event.detail}</p>
                            <p className="text-[10px] text-emerald-400 font-semibold">Actor: <span className="uppercase">{event.actor}</span></p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-white/5 bg-[#1e293b]/20 flex justify-end gap-2 rounded-b-2xl">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="bg-gray-800 hover:bg-gray-700 text-xs font-bold text-white px-5 py-2 rounded-xl transition-all"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
