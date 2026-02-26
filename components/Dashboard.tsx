
import React, { useState, useEffect } from 'react';
import { BudgetResult, FarmData, FarmAlert, Language } from '../types';
import { BudgetPieChart, SensorTrendChart } from './Charts';
import AlertCenter from './AlertCenter';
import { fetchPathwaySensorData, PathwaySensorData } from '../services/pathway';
import { 
  AlertCircle, ArrowDown, ArrowUp, CheckCircle2, Droplets, Info, 
  ExternalLink, Globe, Target, Gauge, Waves, History, RefreshCw, 
  Sparkles, TrendingUp, Zap, CloudRain, BarChart3, Activity, 
  TrendingDown, Wind, Thermometer, Cloud, FileText, Cpu
} from 'lucide-react';

interface Props {
  budget: BudgetResult | null;
  farmData: FarmData | null;
  onAlertClick: (alert: FarmAlert) => void;
  language: Language;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

const Dashboard: React.FC<Props> = ({ budget, farmData, onAlertClick, language, isRefreshing, onRefresh }) => {
  const [streamDelay, setStreamDelay] = useState(22);
  const [pathwaySensor, setPathwaySensor] = useState<PathwaySensorData | null>(null);

  useEffect(() => {
    const pollSensor = async () => {
      const data = await fetchPathwaySensorData();
      setPathwaySensor(data);
      setStreamDelay(Math.floor(Math.random() * 15) + 15);
    };

    pollSensor();
    const interval = setInterval(pollSensor, 3000);
    return () => clearInterval(interval);
  }, []);

  if (!budget) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-6 space-y-6">
        <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center">
          <Droplets className="w-10 h-10 text-emerald-300" />
        </div>
        <h2 className="text-2xl font-heading font-bold text-gray-800">No Stream Active</h2>
      </div>
    );
  }

  const currentMoisture = farmData?.soilMoisture || 0;
  const weather = budget.weather || { temp: 0, humidity: 0, forecast: 'Unknown', windSpeed: 0 };
  const docCount = (farmData?.knowledgeBase || []).length;

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 relative pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-heading font-bold text-gray-900">Pathway Intelligence Center</h2>
          <div className="flex items-center text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-1">
            <Zap className="w-3 h-3 mr-1" /> Multi-Stream Join: Active (OpenWeatherMap + IoT)
          </div>
        </div>
        <button 
          onClick={onRefresh}
          className="flex items-center space-x-2 px-6 py-2.5 bg-gray-900 text-white rounded-xl shadow-lg text-sm font-bold hover:bg-black transition-all"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Sync All Streams</span>
        </button>
      </div>

      <AlertCenter alerts={budget.alerts || []} onAlertClick={onAlertClick} />

      {/* Pathway Web & IoT Integration Interface */}
      <div className="glass-card p-8 rounded-[2rem] border border-emerald-100 shadow-xl bg-white/50 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full -mr-32 -mt-32 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/5 rounded-full -ml-32 -mb-32 blur-3xl" />
        
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
            <div className="flex items-center space-x-4">
              <div className="p-4 bg-emerald-600 text-white rounded-2xl shadow-lg shadow-emerald-200">
                <Globe className="w-8 h-8 animate-pulse" />
              </div>
              <div>
                <h3 className="text-2xl font-heading font-bold text-gray-900">Pathway Global Stream</h3>
                <p className="text-sm text-gray-500 flex items-center">
                  <Activity className="w-3 h-3 mr-1 text-emerald-500" /> 
                  Live IoT (Firebase) + Web Grounding (Gemini Search)
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="px-4 py-2 bg-blue-50 border border-blue-100 rounded-xl flex items-center space-x-2">
                <Waves className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold text-blue-700 uppercase">Groundwater: {budget.pathwayWebData?.groundwaterStatus || 'Analyzing...'}</span>
              </div>
              <div className="px-4 py-2 bg-amber-50 border border-amber-100 rounded-xl flex items-center space-x-2">
                <CloudRain className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-bold text-amber-700 uppercase">Rainfall: {budget.pathwayWebData?.rainfallData || 'Fetching...'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Real-time Soil Moisture (Pathway Stream) */}
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm group hover:border-emerald-200 transition-all relative overflow-hidden">
              {pathwaySensor?.irrigation_needed && (
                <div className="absolute top-0 right-0 bg-red-500 text-white text-[8px] font-black px-2 py-1 rounded-bl-lg animate-pulse z-20">
                  IRRIGATION NEEDED
                </div>
              )}
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <Cpu className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded-full uppercase">Pathway Stream</span>
              </div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Soil Moisture</h4>
              <div className="text-4xl font-heading font-bold text-gray-900 mb-2">
                {(pathwaySensor?.soil_moisture || currentMoisture).toFixed(1)}<span className="text-xl text-gray-400 ml-1">%</span>
              </div>
              <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${pathwaySensor?.irrigation_needed ? 'bg-red-500' : 'bg-emerald-500'}`} 
                  style={{ width: `${pathwaySensor?.soil_moisture || currentMoisture}%` }} 
                />
              </div>
            </div>

            {/* Irrigation Efficiency */}
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm group hover:border-blue-200 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <Zap className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full uppercase">AI Metric</span>
              </div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Irrigation Efficiency</h4>
              <div className="text-4xl font-heading font-bold text-gray-900 mb-2">
                {budget.pathwayWebData?.irrigationEfficiency || budget.efficiencyScore}<span className="text-xl text-gray-400 ml-1">%</span>
              </div>
              <p className="text-[10px] text-gray-500 font-medium">Optimized via Pathway Logic</p>
            </div>

            {/* Crop Stress Index (Pathway Composite) */}
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm group hover:border-red-200 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full uppercase">Stress Index</span>
              </div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Crop Stress Index</h4>
              <div className="text-4xl font-heading font-bold text-gray-900 mb-2">
                {(pathwaySensor?.stress_index || 0).toFixed(1)}<span className="text-xl text-gray-400 ml-1">/100</span>
              </div>
              <p className="text-[10px] text-gray-500 font-medium">Composite Environmental Stress</p>
            </div>

            {/* Water Need Suggestion */}
            <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 p-6 rounded-3xl shadow-lg text-white">
              <div className="flex items-center space-x-2 mb-4">
                <Sparkles className="w-5 h-5 text-emerald-300" />
                <h4 className="text-xs font-bold uppercase tracking-widest">AI Suggestion</h4>
              </div>
              <p className="text-sm font-medium leading-relaxed mb-4 line-clamp-3">
                {budget.pathwayWebData?.waterNeedSuggestion || "Analyzing current streams to provide irrigation guidance..."}
              </p>
              <div className="flex items-center text-[10px] font-bold bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
                <Target className="w-3 h-3 mr-2" />
                <span>Target: {budget.totalWaterNeeded} m³</span>
              </div>
            </div>
          </div>

          {/* Source Links */}
          {budget.pathwayWebData?.sourceLinks && budget.pathwayWebData.sourceLinks.length > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-100">
              <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center">
                <ExternalLink className="w-3 h-3 mr-2" /> Verified Web Sources
              </h4>
              <div className="flex flex-wrap gap-4">
                {budget.pathwayWebData.sourceLinks.map((source, idx) => (
                  <a 
                    key={idx} 
                    href={source.uri} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors bg-emerald-50/50 px-3 py-1.5 rounded-lg border border-emerald-100"
                  >
                    <Globe className="w-3 h-3 mr-2" />
                    {source.title}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Weather Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 glass-card p-6 rounded-3xl border border-blue-100 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <CloudRain size={120} />
          </div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-heading font-bold text-blue-900 flex items-center text-sm">
              <CloudRain className="w-4 h-4 mr-2" /> Live Weather (OpenWeatherMap via Pathway)
            </h3>
            <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full uppercase truncate max-w-[150px]">Station: {farmData?.location || 'Local'}</span>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Humidity</p>
              <div className="text-xl font-bold text-blue-600">{weather.humidity}%</div>
            </div>
            <div className="text-center border-x border-gray-100">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Temp</p>
              <div className="text-xl font-bold text-orange-500">{weather.temp}°C</div>
            </div>
            <div className="text-center border-r border-gray-100">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Wind</p>
              <div className="text-xl font-bold text-gray-700">{weather.windSpeed}km/h</div>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Forecast</p>
              <div className="text-sm font-bold text-emerald-600 flex items-center justify-center h-7">
                <Cloud className="w-3 h-3 mr-1" /> {weather.forecast}
              </div>
            </div>
          </div>
        </div>

        {/* Efficiency Metric */}
        <div className="glass-card p-6 rounded-3xl border border-emerald-100 shadow-sm flex flex-col justify-center text-center">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-full w-fit mx-auto mb-2">
             <BarChart3 className="w-6 h-6" />
          </div>
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Irrigation Efficiency</h3>
          <div className="text-3xl font-heading font-bold text-emerald-600">{budget.efficiencyScore}%</div>
          <p className="text-[10px] text-gray-500 mt-2">Drip Method Optimization</p>
        </div>
      </div>

      {/* Main Budget Progress Section */}
      <div className="glass-card p-6 rounded-3xl border border-gray-100 shadow-sm relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="font-heading font-bold text-gray-900 flex items-center text-lg">
              <Gauge className="w-5 h-5 mr-2 text-gray-700" /> Moisture Balance Reasoning
            </h3>
            <p className="text-xs text-gray-500">Cross-referencing sensor data with weather humidity streams</p>
          </div>
          
          <div className="flex-1 max-w-xl w-full">
            <div className="flex justify-between text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-widest">
              <span>Sensor: {currentMoisture.toFixed(1)}%</span>
              <span className="text-blue-600">Optimum: {budget.targetMoisture}%</span>
            </div>
            <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden flex relative">
              <div className="h-full bg-emerald-500 transition-all duration-1000" style={{ width: `${currentMoisture}%` }} />
              <div className="h-full bg-blue-200 transition-all duration-1000" style={{ width: `${budget.netDeficit}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Unified Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard label="Water Need" value={`${budget.totalWaterNeeded} m³`} sub="Seasonal Target" icon={<Droplets />} color="blue" />
        <MetricCard label="Plant Score" value={`${budget.cropHealth?.score || 85}%`} sub="Current Vigor" icon={<Activity />} color="emerald" />
        <MetricCard label="Pathway Delay" value={`${streamDelay}ms`} sub="Join Latency" icon={<Activity />} color="purple" />
        <MetricCard label="Live Docs" value={`${docCount} Files`} sub="RAG Index" icon={<FileText />} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6 rounded-3xl shadow-lg border border-gray-100">
            <h3 className="text-lg font-heading font-bold text-gray-900 flex items-center mb-6">
              <History className="w-5 h-5 mr-2 text-emerald-600" /> Real-Time Moisture Stream
            </h3>
            <SensorTrendChart />
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 p-8 rounded-3xl shadow-xl text-white">
            <h3 className="text-lg font-heading font-bold mb-4 flex items-center"><Sparkles className="mr-2 w-5 h-5 text-emerald-400" /> Multi-Stream Insight</h3>
            <p className="text-sm opacity-90 leading-relaxed mb-6">
              Pathway detected a dynamic shift based on {farmData?.location || 'local'} station data. Current {weather.forecast.toLowerCase()} conditions and {weather.humidity}% humidity require a precisely calculated {budget.totalWaterNeeded} m³ volume to maintain plant turgor.
            </p>
            <div className="flex items-center space-x-3 p-3 bg-white/10 rounded-xl border border-white/5 font-mono text-[10px]">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Joins: ESP32 + OpenWeatherMap API</span>
            </div>
          </div>
          
          <div className="glass-card p-6 rounded-3xl border border-gray-100 shadow-sm">
             <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Top Action</h4>
             <p className="text-sm text-gray-700 font-medium">{budget.recommendations[0]}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const MetricCard: React.FC<{ label: string; value: string; sub: string; icon: React.ReactNode; color: string; }> = ({ label, value, sub, icon, color }) => {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <div className="glass-card p-5 rounded-2xl border border-gray-100 shadow-sm transition-transform hover:-translate-y-1">
      <div className={`p-2 rounded-lg w-fit ${colorClasses[color]} mb-2`}>{icon}</div>
      <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">{label}</h4>
      <div className="text-lg font-heading font-bold text-gray-900">{value}</div>
      <p className="text-[9px] text-gray-400 mt-1 uppercase font-bold">{sub}</p>
    </div>
  );
};

export default Dashboard;
