import { useState, useEffect, useRef } from 'react';

// Programmatic alert sound generator using Web Audio API
const playAlertSound = (isEmergency = false) => {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const audioCtx = new AudioContextClass();
    
    // Explicitly resume context if suspended (browser autoplay policy)
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (isEmergency) {
      // Emergency: loud sawtooth siren sweep
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, audioCtx.currentTime);
      osc.frequency.linearRampToValueAtTime(1000, audioCtx.currentTime + 0.2);
      osc.frequency.linearRampToValueAtTime(600, audioCtx.currentTime + 0.4);
      osc.frequency.linearRampToValueAtTime(1000, audioCtx.currentTime + 0.6);
      osc.frequency.linearRampToValueAtTime(600, audioCtx.currentTime + 0.8);
      
      gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.8);
      
      osc.start(audioCtx.currentTime);
      osc.stop(audioCtx.currentTime + 0.8);
    } else {
      // Normal: clean warning beep
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, audioCtx.currentTime);
      
      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.3);
      
      osc.start(audioCtx.currentTime);
      osc.stop(audioCtx.currentTime + 0.3);
    }
  } catch (err) {
    console.warn("Pemutaran audio diblokir atau gagal:", err);
  }
};

export default function Dashboard({ token, role }) {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCall, setSelectedCall] = useState(null);
  const [events, setEvents] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [escalating, setEscalating] = useState(false);
  const [escalationResult, setEscalationResult] = useState(null);
  
  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, WAITING, ACKNOWLEDGED, IN_PROGRESS, ESCALATED

  // Ref to track call IDs that we have already alerted for
  const prevWaitingIdsRef = useRef(new Set());

  const fetchCalls = async () => {
    try {
      const res = await fetch('http://localhost:5001/calls', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Gagal mengambil data nurse call.');
      const data = await res.json();
      const activeCalls = data.filter(c => c.status !== 'RESOLVED');
      
      // Real-time Sound Alert Logic for new incoming calls
      const currentWaiting = activeCalls.filter(c => c.status === 'WAITING');
      const newWaiting = currentWaiting.filter(c => !prevWaitingIdsRef.current.has(c.id));
      
      if (newWaiting.length > 0) {
        const isEmergencyCall = newWaiting.some(c => c.priority >= 8 || c.isEmergency);
        playAlertSound(isEmergencyCall);
      }
      
      // Update ref to track current waiting alerts
      prevWaitingIdsRef.current = new Set(currentWaiting.map(c => c.id));
      
      setCalls(activeCalls);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalls();
    const interval = setInterval(fetchCalls, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      const res = await fetch(`http://localhost:5001/calls/${id}/status`, {
        method: 'PATCH',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Gagal memperbarui status');
      fetchCalls();
      // If modal is open, refresh detail
      if (selectedCall && selectedCall.id === id) {
        const updatedCall = await res.json();
        setSelectedCall(updatedCall);
        fetchEvents(id);
      }
    } catch (err) {
      console.error(err);
    }
  };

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
      console.error("Gagal memuat timeline", err);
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
      console.error("Gagal memuat evidence", err);
    }
  };

  const handleOpenDetail = (call) => {
    setSelectedCall(call);
    setEvents([]);
    setEvidence([]);
    setUploadError('');
    setIsModalOpen(true);
    fetchEvents(call.id);
    fetchEvidence(call.id);
  };

  const handleUploadEvidence = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    setUploadError('');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`http://localhost:5001/calls/${selectedCall.id}/evidence`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!res.ok) throw new Error('Gagal mengunggah file bukti');
      
      // Refresh list
      fetchEvidence(selectedCall.id);
      fetchEvents(selectedCall.id);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const triggerEscalation = async () => {
    setEscalating(true);
    setEscalationResult(null);
    try {
      const res = await fetch('http://localhost:5001/calls/escalate-overdue?thresholdMinutes=5', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEscalationResult(data);
        fetchCalls();
        setTimeout(() => setEscalationResult(null), 5000);
      }
    } catch (err) {
      console.error("Gagal memicu eskalasi otomatis", err);
    } finally {
      setEscalating(false);
    }
  };

  // Stats calculation
  const totalCount = calls.length;
  const waitingCount = calls.filter(c => c.status === 'WAITING').length;
  const progressCount = calls.filter(c => c.status === 'IN_PROGRESS' || c.status === 'ACKNOWLEDGED').length;
  const escalatedCount = calls.filter(c => c.status === 'ESCALATED').length;

  // Search and status filter logic
  const filteredCalls = calls.filter(call => {
    const matchesSearch = 
      call.roomName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.callTypeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (call.notes && call.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = 
      statusFilter === 'ALL' || 
      call.status === statusFilter || 
      (statusFilter === 'IN_PROGRESS' && call.status === 'ACKNOWLEDGED');

    return matchesSearch && matchesStatus;
  });

  const renderButtons = (call, isEmergency) => {
    const btnClass = "px-4 py-2 rounded-xl font-bold text-white transition-all text-xs shadow-md active:scale-95";
    
    if (call.status === 'WAITING') {
      return (
        <button 
          onClick={(e) => { e.stopPropagation(); handleUpdateStatus(call.id, 'ACKNOWLEDGED'); }} 
          className={`${btnClass} bg-amber-500 hover:bg-amber-600 hover:shadow-amber-500/20`}
        >
          Acknowledge
        </button>
      );
    }
    if (call.status === 'ACKNOWLEDGED') {
      return (
        <button 
          onClick={(e) => { e.stopPropagation(); handleUpdateStatus(call.id, 'IN_PROGRESS'); }} 
          className={`${btnClass} bg-blue-500 hover:bg-blue-600 hover:shadow-blue-500/20`}
        >
          Mulai Proses
        </button>
      );
    }
    if (call.status === 'IN_PROGRESS') {
      return (
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          {!isEmergency && (
            <button 
              onClick={() => handleUpdateStatus(call.id, 'ESCALATED')} 
              className={`${btnClass} bg-rose-600 hover:bg-rose-700 hover:shadow-rose-500/20`}
            >
              Eskalasi
            </button>
          )}
          <button 
            onClick={() => handleUpdateStatus(call.id, 'RESOLVED')} 
            className={`${btnClass} bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-500/20`}
          >
            Selesaikan
          </button>
        </div>
      );
    }
    if (call.status === 'ESCALATED') {
      return (
        <button 
          onClick={(e) => { e.stopPropagation(); handleUpdateStatus(call.id, 'RESOLVED'); }} 
          className={`${btnClass} bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-500/20`}
        >
          Selesaikan
        </button>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats Overview */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white font-display">Monitoring Aktif</h2>
          <p className="text-gray-400 text-sm">Portal alaram darurat dan penanganan kamar perawatan</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Audio Test Button */}
          <button
            onClick={() => playAlertSound(false)}
            className="bg-gray-800 hover:bg-gray-700 border border-white/10 text-gray-300 text-xs font-bold py-2.5 px-4 rounded-xl transition-all"
          >
            Test Bunyi Alaram
          </button>

          {/* Global Admin/Manager actions */}
          {(role === 'ADMIN' || role === 'MANAGER') && (
            <button
              onClick={triggerEscalation}
              disabled={escalating}
              className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold py-2.5 px-4 rounded-xl transition-all disabled:opacity-50"
            >
              {escalating ? 'Menyecan...' : 'Scan Overdue (5 Menit)'}
            </button>
          )}
        </div>
      </div>

      {escalationResult && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3.5 rounded-xl text-xs font-semibold animate-fade-in flex items-center justify-between">
          <span>Berhasil menyecan eskalasi! <strong>{escalationResult.escalatedCount}</strong> panggilan berhasil diekskalasi secara otomatis.</span>
          <button onClick={() => setEscalationResult(null)} className="text-emerald-400 hover:text-white font-bold ml-2">x</button>
        </div>
      )}

      {/* Grid Status Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-2xl border border-white/5 flex flex-col justify-between">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Panggilan</span>
          <span className="text-3xl font-extrabold text-white mt-2 font-display">{totalCount}</span>
        </div>
        <div className="glass-card p-4 rounded-2xl border border-white/5 relative overflow-hidden">
          <div className="flex flex-col justify-between h-full">
            <span className="text-xs font-bold text-red-400 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
              Waiting
            </span>
            <span className="text-3xl font-extrabold text-white mt-2 font-display">{waitingCount}</span>
          </div>
        </div>
        <div className="glass-card p-4 rounded-2xl border border-white/5">
          <div className="flex flex-col justify-between h-full">
            <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">In Progress</span>
            <span className="text-3xl font-extrabold text-white mt-2 font-display">{progressCount}</span>
          </div>
        </div>
        <div className="glass-card p-4 rounded-2xl border border-white/5 relative overflow-hidden">
          <div className="flex flex-col justify-between h-full">
            <span className="text-xs font-bold text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
              Escalated
            </span>
            <span className="text-3xl font-extrabold text-white mt-2 font-display">{escalatedCount}</span>
          </div>
        </div>
      </div>

      {/* Search & Tabs filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <input 
            type="text" 
            placeholder="Cari ruangan, jenis panggilan, atau catatan..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full glass-input rounded-xl py-3 px-4 text-sm outline-none"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-3 text-gray-400 hover:text-white">x</button>
          )}
        </div>
        
        <div className="flex bg-[#121a2c] p-1 rounded-xl border border-white/5 overflow-x-auto whitespace-nowrap scrollbar-none">
          {['ALL', 'WAITING', 'IN_PROGRESS', 'ESCALATED'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all uppercase ${statusFilter === status ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-200'}`}
            >
              {status === 'IN_PROGRESS' ? 'Progress' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Active Calls List */}
      {error && <div className="text-red-400 bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-sm font-semibold">{error}</div>}
      
      {filteredCalls.length === 0 ? (
        <div className="text-center py-16 glass-card rounded-2xl border border-white/5 text-gray-500 flex flex-col items-center justify-center">
          <span className="text-3xl mb-2 text-gray-400">✓</span>
          <p className="font-semibold text-gray-300">Tidak ada panggilan aktif</p>
          <p className="text-xs text-gray-500 mt-1">Semua alaram telah tertangani atau gunakan filter lain.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredCalls.map(call => {
            const isEmergency = call.priority >= 8 || call.isEmergency || call.status === 'ESCALATED';
            const bgBorder = isEmergency 
              ? 'border-red-500/30 hover:border-red-500/50 bg-gradient-to-r from-red-950/20 to-[#161e31]/70' 
              : 'border-white/5 hover:border-blue-500/30 bg-[#161e31]/40';
            const badgeColor = isEmergency 
              ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
              : 'bg-blue-500/20 text-blue-400 border border-blue-500/20';

            return (
              <div 
                key={call.id} 
                onClick={() => handleOpenDetail(call)}
                className={`p-5 rounded-2xl border ${bgBorder} shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-5 transition-all duration-300 cursor-pointer transform hover:scale-[1.01] hover:shadow-2xl`}
              >
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-bold text-white font-display">{call.roomName}</h3>
                    <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${badgeColor}`}>
                      {call.callTypeName}
                    </span>
                    {call.isEmergency && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white animate-pulse">
                        EMERGENCY
                      </span>
                    )}
                  </div>
                  
                  {call.notes && (
                    <p className="text-xs text-gray-400 bg-black/25 px-3 py-1.5 rounded-xl inline-block max-w-full truncate border border-white/5">
                      Catatan: {call.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      Waktu: {new Date(call.createdAt).toLocaleTimeString()}
                    </span>
                    <span>• Priority Score: <strong className="text-white">{call.priority}</strong></span>
                    {call.sourceDeviceName && (
                      <span className="text-gray-400 font-semibold bg-gray-800/50 px-2 py-0.5 rounded border border-white/5">
                        Device: {call.sourceDeviceName}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 justify-between border-t border-white/5 pt-4 md:border-none md:pt-0">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-gray-500 font-bold uppercase">Status</span>
                    <span className={`text-xs font-extrabold uppercase mt-0.5 ${call.status === 'WAITING' ? 'text-red-400' : call.status === 'ESCALATED' ? 'text-amber-500' : 'text-blue-400'}`}>
                      {call.status}
                    </span>
                  </div>
                  <div className="flex items-center">
                    {renderButtons(call, isEmergency)}
                  </div>
                </div>
              </div>
            );
          })}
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
                <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">Detail Panggilan</span>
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
                      <strong className="text-emerald-400 uppercase font-semibold">{selectedCall.assignedTo || 'Belum Ditangani'}</strong>
                    </div>
                  </div>
                  {selectedCall.notes && (
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                      <span className="text-xs text-gray-500 block mb-1">Catatan Staf/Device:</span>
                      <p className="text-sm text-gray-300 italic">{selectedCall.notes}</p>
                    </div>
                  )}

                  {/* Actions inside modal */}
                  <div className="flex gap-2 pt-2">
                    {renderButtons(selectedCall, selectedCall.priority >= 8)}
                  </div>
                </div>

                {/* Evidence Files Block */}
                <div className="glass-card p-5 rounded-xl border border-white/5 space-y-4">
                  <h4 className="text-sm font-extrabold text-white uppercase tracking-wider border-b border-white/5 pb-2">File Bukti & Handover</h4>
                  
                  {/* File Upload Trigger */}
                  <div>
                    <label className="relative flex flex-col items-center justify-center w-full h-24 border-2 border-white/10 border-dashed rounded-xl cursor-pointer hover:bg-white/5 transition-all">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <span className="text-xs text-gray-300 font-semibold mb-1">Pilih File Bukti</span>
                        <p className="text-[10px] text-gray-400">
                          {uploading ? 'Sedang mengunggah...' : 'Klik untuk Unggah Bukti Baru'}
                        </p>
                      </div>
                      <input 
                        type="file" 
                        className="hidden" 
                        onChange={handleUploadEvidence} 
                        disabled={uploading} 
                      />
                    </label>
                    {uploadError && <p className="text-xs text-rose-500 mt-2">{uploadError}</p>}
                  </div>

                  {/* List Evidence */}
                  {evidence.length === 0 ? (
                    <p className="text-xs text-gray-500 italic text-center py-4">Belum ada file bukti yang diunggah.</p>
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
                          {/* Dot indicator */}
                          <span className="absolute -left-[21px] top-0 w-3.5 h-3.5 rounded-full border border-[#0f172a] bg-blue-500 flex items-center justify-center">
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
                            <p className="text-[10px] text-blue-400 font-semibold">Actor: <span className="uppercase">{event.actor}</span></p>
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
