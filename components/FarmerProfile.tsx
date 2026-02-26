
import React, { useState, useRef } from 'react';
import { FarmData, Language, IndexedPDF } from '../types';
import { CROPS, SEASONS, IRRIGATION_METHODS } from '../constants';
import { User, Home, MapPin, Sprout, Ruler, Database, Settings2, Droplets, Waves, FileText, Upload, X, CheckCircle2, FileUp, Loader2 } from 'lucide-react';

interface Props {
  onSave: (data: FarmData) => void;
  initialData: FarmData | null;
  isSaving: boolean;
  language: Language;
}

const FarmerProfile: React.FC<Props> = ({ onSave, initialData, isSaving, language }) => {
  const [indexingFiles, setIndexingFiles] = useState<string[]>([]);
  
  const [formData, setFormData] = useState<FarmData>(initialData || {
    farmerName: '',
    farmName: '',
    location: '',
    season: SEASONS[0],
    crop: CROPS[0],
    area: 5,
    irrigationMethod: IRRIGATION_METHODS[0],
    groundwaterLevel: 25,
    rainfallIndex: 0,
    soilMoisture: 45,
    plantingDate: new Date().toISOString().split('T')[0],
    knowledgeBase: [
      { id: '1', name: 'Wheat_Irrigation_Manual_v1.pdf', size: '1.2 MB', date: '2024-05-12', status: 'indexed' },
      { id: '2', name: 'Soil_Health_Guidelines.pdf', size: '2.5 MB', date: '2024-06-01', status: 'indexed' },
      { id: '3', name: 'Drip_Maintenance_Protocols.pdf', size: '0.8 MB', date: '2024-08-15', status: 'indexed' }
    ],
    firebase: {
      enabled: false,
      databaseURL: '',
      deviceId: '',
      apiKey: '',
      minMoisture: 0, 
      maxMoisture: 4095
    }
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (name.startsWith('firebase.')) {
      const field = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        firebase: {
          ...prev.firebase!,
          [field]: type === 'checkbox' 
            ? (e.target as HTMLInputElement).checked 
            : (['minMoisture', 'maxMoisture'].includes(field)) ? parseFloat(value) : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: (['area', 'groundwaterLevel', 'rainfallIndex', 'soilMoisture'].includes(name))
          ? parseFloat(value) 
          : value
      }));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const fileList: File[] = Array.from(files);
    const newFileIds = fileList.map(() => Math.random().toString(36).substring(7));
    
    setIndexingFiles(prev => [...prev, ...newFileIds]);

    // Simulate Pathway RAG indexing time
    setTimeout(() => {
      const newFiles: IndexedPDF[] = fileList.map((file, idx) => ({
        id: newFileIds[idx],
        name: file.name,
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        date: new Date().toISOString().split('T')[0],
        status: 'indexed'
      }));

      setFormData(prev => ({
        ...prev,
        knowledgeBase: [...(prev.knowledgeBase || []), ...newFiles]
      }));
      setIndexingFiles(prev => prev.filter(id => !newFileIds.includes(id)));
    }, 2500);
  };

  const removeFile = (id: string) => {
    setFormData(prev => ({
      ...prev,
      knowledgeBase: (prev.knowledgeBase || []).filter(f => f.id !== id)
    }));
  };

  const handleGetCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setFormData(prev => ({ ...prev, location: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}` }));
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="glass-card p-6 md:p-10 rounded-3xl shadow-xl border border-emerald-100/20">
        <div className="mb-8 text-center md:text-left">
          <h2 className="text-3xl font-heading font-bold text-emerald-900">Farmer Profile</h2>
          <p className="text-gray-500">Define your farm details, IoT preferences, and Pathway Knowledge Base.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Identity Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-emerald-600 uppercase tracking-widest flex items-center">
              <User className="w-4 h-4 mr-2" /> Identity
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Farmer Full Name</label>
                <input
                  type="text"
                  name="farmerName"
                  value={formData.farmerName}
                  onChange={handleChange}
                  className="w-full p-3 bg-white text-gray-900 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Farm Name</label>
                <input
                  type="text"
                  name="farmName"
                  value={formData.farmName}
                  onChange={handleChange}
                  className="w-full p-3 bg-white text-gray-900 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  required
                />
              </div>
            </div>
          </div>

          {/* Farm Details Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-emerald-600 uppercase tracking-widest flex items-center">
              <Home className="w-4 h-4 mr-2" /> Farm Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Location</label>
                  <div className="flex space-x-2">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                        placeholder="City, Country or lat, lon"
                        className="w-full p-3 bg-white text-gray-900 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                        required
                      />
                      <p className="text-[9px] text-gray-400 mt-1 ml-1">Format: "Delhi, India" or "28.6139, 77.2090"</p>
                    </div>
                    <button type="button" onClick={handleGetCurrentLocation} className="p-3 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-colors" title="Get current location">📍</button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Agricultural Season</label>
                  <select name="season" value={formData.season} onChange={handleChange} className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none">
                    {SEASONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Crop</label>
                    <select name="crop" value={formData.crop} onChange={handleChange} className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none">
                      {CROPS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Planting Date</label>
                    <input 
                      type="date" 
                      name="plantingDate" 
                      value={formData.plantingDate} 
                      onChange={handleChange} 
                      className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" 
                      required 
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Area (Ha)</label>
                    <div className="relative">
                      <input
                        type="number"
                        name="area"
                        value={formData.area}
                        onChange={handleChange}
                        step="0.1"
                        min="0.1"
                        className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none pr-10"
                        required
                      />
                      <Ruler className="absolute right-3 top-3.5 w-4 h-4 text-gray-300" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Irrigation Method</label>
                    <select name="irrigationMethod" value={formData.irrigationMethod} onChange={handleChange} className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none">
                      {IRRIGATION_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Knowledge Base Section */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-emerald-600 uppercase tracking-widest flex items-center">
                <FileText className="w-4 h-4 mr-2" /> Pathway Knowledge Base
              </h3>
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors"
              >
                <FileUp className="w-3 h-3 mr-1" /> Add Manuals
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
                multiple 
                accept=".pdf" 
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(formData.knowledgeBase || []).map(file => (
                <div key={file.id} className="p-3 bg-slate-50 border border-gray-200 rounded-2xl flex items-center justify-between group transition-all hover:bg-white hover:shadow-sm">
                  <div className="flex items-center space-x-3 overflow-hidden">
                    <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">{file.name}</p>
                      <p className="text-[10px] text-gray-400 font-medium">{file.size} • {file.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100/50 px-1.5 py-0.5 rounded-md uppercase tracking-tight">Indexed</span>
                    <button 
                      type="button" 
                      onClick={() => removeFile(file.id)}
                      className="p-1.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {indexingFiles.map(id => (
                <div key={id} className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between animate-pulse">
                   <div className="flex items-center space-x-3">
                    <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                    <div>
                      <p className="text-xs font-bold text-emerald-900">Pathway Indexing...</p>
                      <p className="text-[10px] text-emerald-600">Vectorizing content</p>
                    </div>
                  </div>
                </div>
              ))}
              {(formData.knowledgeBase || []).length === 0 && indexingFiles.length === 0 && (
                <div className="md:col-span-2 py-8 border-2 border-dashed border-gray-100 rounded-3xl flex flex-col items-center justify-center text-center">
                  <Upload className="w-8 h-8 text-gray-200 mb-2" />
                  <p className="text-xs text-gray-400 font-medium">Upload PDF manuals to enable Knowledge Base grounded advice.</p>
                </div>
              )}
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* IoT Section */}
          <div className="bg-slate-50 p-6 rounded-3xl border border-gray-200/50 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-emerald-600 rounded-xl text-white">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Firebase IoT Integration</h3>
                  <p className="text-[10px] text-gray-500">Connect to /field1/soilMoisture</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  name="firebase.enabled" 
                  checked={formData.firebase?.enabled} 
                  onChange={handleChange} 
                  className="sr-only peer" 
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {formData.firebase?.enabled && (
              <div className="space-y-6 animate-in fade-in slide-in-from-top-2">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Database URL</label>
                  <input
                    type="text"
                    name="firebase.databaseURL"
                    value={formData.firebase.databaseURL}
                    onChange={handleChange}
                    placeholder="https://your-project.firebaseio.com"
                    className="w-full p-3 bg-white text-gray-900 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>

                <div className="bg-white/50 p-4 rounded-2xl border border-gray-100">
                  <h4 className="text-[10px] font-bold text-emerald-800 uppercase tracking-widest mb-3 flex items-center">
                    <Settings2 className="w-3 h-3 mr-1" /> Sensor Calibration
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-tight">Raw Value @ Dry (0%)</label>
                      <input
                        type="number"
                        name="firebase.minMoisture"
                        value={formData.firebase.minMoisture}
                        onChange={handleChange}
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg outline-none text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-tight">Raw Value @ Wet (100%)</label>
                      <input
                        type="number"
                        name="firebase.maxMoisture"
                        value={formData.firebase.maxMoisture}
                        onChange={handleChange}
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg outline-none text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={isSaving}
              className={`w-full py-4 rounded-2xl text-white font-bold text-lg shadow-xl transition-all flex items-center justify-center ${
                isSaving ? 'bg-emerald-300' : 'bg-emerald-600 hover:bg-emerald-700 hover:-translate-y-1'
              }`}
            >
              {isSaving ? (
                <div className="flex items-center">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                  Saving...
                </div>
              ) : 'Save Profile & Start Monitoring'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FarmerProfile;
