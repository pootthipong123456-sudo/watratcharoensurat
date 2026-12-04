import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Car,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  Lightbulb,
  Menu,
  Moon,
  RotateCw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { CAMPUS_LOCATIONS } from '../data/locations';
import { CampusSceneManager } from '../three/CampusSceneManager';
import type { LocationZone, WeatherMode } from '../types/campus';

const ZONE_FILTERS: Array<{ id: 'all' | LocationZone; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'central', label: 'โซนกลาง' },
  { id: 'front', label: 'ด้านหน้า' },
  { id: 'activity', label: 'กีฬา/สวน' },
  { id: 'support', label: 'อื่นๆ' },
];

const TIME_PRESETS = [
  { id: 'morning', label: 'เช้า', hour: 8.0, icon: Sunrise },
  { id: 'day', label: 'กลางวัน', hour: 13.0, icon: Sun },
  { id: 'sunset', label: 'เย็น', hour: 17.75, icon: Sunset },
  { id: 'night', label: 'กลางคืน', hour: 20.5, icon: Moon },
] as const;

function formatThaiHour(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getPeriodLabel(hour: number): string {
  if (hour >= 5.5 && hour < 9.5) return 'ยามเช้า';
  if (hour >= 9.5 && hour < 16.5) return 'กลางวัน';
  if (hour >= 16.5 && hour < 19.0) return 'ยามเย็น';
  return 'กลางคืน';
}

export default function SchoolMapViewer() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<CampusSceneManager | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoneFilter, setZoneFilter] = useState<'all' | LocationZone>('all');
  const [leftMenuOpen, setLeftMenuOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [labelsVisible, setLabelsVisible] = useState(true);
  const [vehiclesVisible, setVehiclesVisible] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [timeHour, setTimeHour] = useState(13.0);
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('clear');
  const [contextLost, setContextLost] = useState(false);

  const isNightMode = timeHour >= 18.2 || timeHour < 6.0;
  const isRainMode = weatherMode === 'rain';
  const lampsActive = timeHour >= 17.5 || timeHour < 6.5 || isRainMode;

  const filteredLocations = useMemo(() => {
    if (zoneFilter === 'all') return CAMPUS_LOCATIONS;
    return CAMPUS_LOCATIONS.filter((loc) => loc.zone === zoneFilter);
  }, [zoneFilter]);

  const selectedLocation = useMemo(
    () => CAMPUS_LOCATIONS.find((l) => l.id === selectedId) ?? null,
    [selectedId],
  );

  // Initialize Three.js Scene Manager once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const manager = new CampusSceneManager(container, {
      onSelectLocation: (locId) => {
        setSelectedId(locId);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });
    managerRef.current = manager;

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, []);

  // Sync UI state into Scene Manager
  useEffect(() => {
    managerRef.current?.setTimeOfDay(timeHour);
  }, [timeHour]);

  useEffect(() => {
    managerRef.current?.setWeatherMode(weatherMode);
  }, [weatherMode]);

  useEffect(() => {
    managerRef.current?.setLabelsVisible(labelsVisible);
  }, [labelsVisible]);

  useEffect(() => {
    managerRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    managerRef.current?.setVehiclesVisible(vehiclesVisible);
  }, [vehiclesVisible]);

  const handleSelectBuilding = (id: string) => {
    setSelectedId(id);
    setAutoRotate(false);
    managerRef.current?.flyToLocation(id);
  };

  const handleOverview = () => {
    setSelectedId(null);
    managerRef.current?.flyToOverview();
  };

  const handleStepBuilding = (dir: -1 | 1) => {
    if (!selectedId) {
      handleSelectBuilding(CAMPUS_LOCATIONS[0].id);
      return;
    }
    const idx = CAMPUS_LOCATIONS.findIndex((l) => l.id === selectedId);
    const nextIdx = (idx + dir + CAMPUS_LOCATIONS.length) % CAMPUS_LOCATIONS.length;
    handleSelectBuilding(CAMPUS_LOCATIONS[nextIdx].id);
  };

  // Surface styles without backdrop-filter (prevents software WebGL stalls)
  const panelSurface = isNightMode
    ? 'bg-slate-900/95 text-slate-100 border-slate-700/80 shadow-xl'
    : 'bg-white/95 text-slate-800 border-slate-200/90 shadow-lg';

  const mutedText = isNightMode ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Isolated WebGL Mount */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="แผนที่โรงเรียนวัดราษฏร์เจริญ 3 มิติ"
      />

      {/* Context Lost Graceful Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/90 text-white p-6 text-center">
          <p className="text-lg font-display font-semibold mb-2">
            การแสดงผล 3 มิติถูกหยุดชั่วคราว
          </p>
          <p className="text-sm text-slate-300 mb-4">
            กรุณารีเฟรชหน้าเว็บเพื่อโหลดแผนที่ 3 มิติอีกครั้ง
          </p>
          <img
            src="/assets/aistudio/1_926959e9.png"
            alt="แผนผังโรงเรียนวัดราษฏร์เจริญ"
            className="max-w-lg w-full rounded-xl border border-slate-700"
          />
        </div>
      )}

      {/* Floating 3D-Projected Thai Building Labels */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {CAMPUS_LOCATIONS.map((loc) => {
          const isSelected = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => managerRef.current?.registerLabelElement(loc.id, el)}
              type="button"
              onClick={() => handleSelectBuilding(loc.id)}
              style={{
                opacity: 0,
                display: labelsVisible ? undefined : 'none',
              }}
              className={`pointer-events-auto absolute top-0 left-0 group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-lg z-20 scale-105'
                  : isNightMode
                    ? 'bg-slate-900/92 text-slate-100 border-slate-600 hover:bg-slate-800 shadow-md'
                    : 'bg-white/95 text-slate-800 border-slate-200 hover:bg-sky-50 shadow-md'
              }`}
            >
              <span
                className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded text-[11px] font-bold text-white shrink-0"
                style={{ backgroundColor: loc.accentColor }}
              >
                {loc.numberLabel}
              </span>
              <span className="font-display tracking-tight">{loc.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Top Header Bar */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-3">
        {/* Left: Brand / School Name */}
        <div
          className={`pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-xl border ${panelSurface}`}
        >
          <button
            type="button"
            onClick={() => setLeftMenuOpen((v) => !v)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isNightMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
            }`}
            aria-label={leftMenuOpen ? 'ซ่อนเมนูอาคาร' : 'แสดงเมนูอาคาร'}
            title={leftMenuOpen ? 'ซ่อนเมนูอาคาร' : 'แสดงเมนูอาคาร'}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold leading-tight truncate">
              โรงเรียนวัดราษฏร์เจริญ
            </h1>
            <p className={`text-[11px] leading-tight truncate ${mutedText}`}>
              แผนที่ 3 มิติ · สพป.สุราษฎร์ธานี เขต 1
            </p>
          </div>
        </div>

        {/* Center/Right Quick Map Controls */}
        <div
          className={`pointer-events-auto flex items-center gap-1.5 px-2 py-1.5 rounded-xl border ${panelSurface}`}
        >
          <button
            type="button"
            onClick={handleOverview}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedId === null
                ? 'bg-sky-600 text-white'
                : isNightMode
                  ? 'hover:bg-slate-800 text-slate-200'
                  : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>ภาพรวม</span>
          </button>

          <button
            type="button"
            onClick={() => setLabelsVisible((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              labelsVisible
                ? isNightMode
                  ? 'bg-slate-800 text-amber-300'
                  : 'bg-amber-50 text-amber-800'
                : isNightMode
                  ? 'hover:bg-slate-800 text-slate-400'
                  : 'hover:bg-slate-100 text-slate-500'
            }`}
            title="เปิด-ปิดป้ายชื่ออาคาร"
          >
            {labelsVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">ป้ายชื่อ</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              autoRotate
                ? 'bg-emerald-600 text-white'
                : isNightMode
                  ? 'hover:bg-slate-800 text-slate-300'
                  : 'hover:bg-slate-100 text-slate-700'
            }`}
            title="หมุนชมรอบโรงเรียนอัตโนมัติ"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">หมุนรอบ</span>
          </button>

          <button
            type="button"
            onClick={() => setVehiclesVisible((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              vehiclesVisible
                ? 'bg-indigo-600 text-white'
                : isNightMode
                  ? 'hover:bg-slate-800 text-slate-400'
                  : 'hover:bg-slate-100 text-slate-500'
            }`}
            title="เปิด-ปิดรถวิ่งบนถนนหน้าโรงเรียน"
          >
            <Car className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">รถถนน</span>
          </button>
        </div>
      </header>

      {/* Left Sidebar Menu: Building Selector */}
      {leftMenuOpen && (
        <aside
          className={`fixed top-20 left-3 z-20 w-64 max-h-[calc(100vh-110px)] flex flex-col rounded-xl border ${panelSurface}`}
          aria-label="รายการอาคารและสถานที่"
        >
          <div
            className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
              isNightMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-sky-500 shrink-0" />
              <span className="font-display text-xs font-semibold">
                เลือกดูอาคาร ({filteredLocations.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLeftMenuOpen(false)}
              className={`p-1 rounded-md cursor-pointer ${
                isNightMode ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
              }`}
              aria-label="พับเมนูด้านซ้าย"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Zone Filter Tabs */}
          <div
            className={`flex flex-wrap gap-1 px-2.5 py-2 border-b ${
              isNightMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            {ZONE_FILTERS.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setZoneFilter(z.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  zoneFilter === z.id
                    ? 'bg-sky-600 text-white'
                    : isNightMode
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>

          {/* Building List */}
          <div className="campus-scroll overflow-y-auto p-2 space-y-1">
            {filteredLocations.map((loc) => {
              const active = selectedId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelectBuilding(loc.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? isNightMode
                        ? 'bg-sky-600/30 text-white ring-1 ring-sky-400'
                        : 'bg-sky-50 text-sky-950 ring-1 ring-sky-500'
                      : isNightMode
                        ? 'hover:bg-slate-800/80 text-slate-200'
                        : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span
                    className="inline-flex items-center justify-center min-w-6 h-6 px-1 rounded-md text-[11px] font-bold text-white shrink-0"
                    style={{ backgroundColor: loc.accentColor }}
                  >
                    {loc.numberLabel}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{loc.shortName}</div>
                    <div className={`text-[10px] truncate ${mutedText}`}>{loc.zoneLabel}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Right-Side Panel: Day / Night Time & Season Control */}
      <aside
        className={`fixed top-20 right-3 z-20 rounded-xl border transition-all ${panelSurface} ${
          rightPanelOpen ? 'w-56 p-3.5' : 'p-2'
        }`}
        aria-label="แถบปรับเวลากลางวันและกลางคืน และฤดูกาล"
      >
        {!rightPanelOpen ? (
          <button
            type="button"
            onClick={() => setRightPanelOpen(true)}
            className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium cursor-pointer"
            title="เปิดแถบปรับเวลาและฤดูกาล"
          >
            {isRainMode ? (
              <CloudRain className="w-4 h-4 text-sky-400" />
            ) : isNightMode ? (
              <Moon className="w-4 h-4 text-amber-300" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            <span className="tabular-nums">{formatThaiHour(timeHour)}</span>
          </button>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isRainMode ? (
                  <CloudRain className="w-4 h-4 text-sky-400 shrink-0" />
                ) : isNightMode ? (
                  <Moon className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <div>
                  <div className="font-display text-xs font-semibold">ช่วงเวลา</div>
                  <div className={`text-[11px] tabular-nums ${mutedText}`}>
                    {formatThaiHour(timeHour)} · {getPeriodLabel(timeHour)}
                    {isRainMode ? ' · ฤดูฝน' : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRightPanelOpen(false)}
                className={`p-1 rounded-md cursor-pointer ${
                  isNightMode
                    ? 'hover:bg-slate-800 text-slate-400'
                    : 'hover:bg-slate-100 text-slate-500'
                }`}
                aria-label="ย่อแถบเวลา"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Smooth Time Slider */}
            <div>
              <input
                type="range"
                min={6}
                max={23.5}
                step={0.25}
                value={timeHour}
                onChange={(e) => setTimeHour(parseFloat(e.target.value))}
                aria-label="ปรับเวลาของวัน"
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className={`flex justify-between text-[10px] tabular-nums mt-0.5 ${mutedText}`}>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:30</span>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-2 gap-1.5">
              {TIME_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const active = Math.abs(timeHour - preset.hour) < 0.7;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setTimeHour(preset.hour)}
                    className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? preset.id === 'night'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-amber-500 text-slate-950'
                        : isNightMode
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Season / Weather Selector */}
            <div
              className={`pt-2.5 border-t ${
                isNightMode ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <div className="font-display text-xs font-semibold mb-1.5">ฤดูกาล</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setWeatherMode('clear')}
                  className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    !isRainMode
                      ? 'bg-emerald-600 text-white'
                      : isNightMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>ฤดูร้อน</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWeatherMode('rain')}
                  className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isRainMode
                      ? 'bg-sky-600 text-white'
                      : isNightMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <CloudRain className="w-3.5 h-3.5 shrink-0" />
                  <span>ฤดูฝน</span>
                </button>
              </div>
            </div>

            {/* Lighting Status (No pulsing dot) */}
            <div
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] ${
                lampsActive
                  ? isNightMode
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-amber-50 text-amber-800'
                  : isNightMode
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lampsActive
                  ? isRainMode && !isNightMode
                    ? 'เปิดไฟอาคารรับอากาศครึ้มฝน'
                    : 'ไฟอาคารและไฟถนนเปิดสว่าง'
                  : 'ไฟอาคารและไฟถนนปิด'}
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* Bottom Selected Building Detail Card */}
      {selectedLocation ? (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,520px)] rounded-xl border p-4 ${panelSurface}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className="inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg text-sm font-bold text-white shrink-0 mt-0.5"
                style={{ backgroundColor: selectedLocation.accentColor }}
              >
                {selectedLocation.numberLabel}
              </span>
              <div className="min-w-0">
                <div className={`text-[11px] font-medium ${mutedText}`}>
                  {selectedLocation.zoneLabel}
                </div>
                <h2 className="font-display text-base font-bold leading-snug">
                  {selectedLocation.name}
                </h2>
                <p className={`text-xs leading-relaxed mt-1 ${mutedText}`}>
                  {selectedLocation.description}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={`p-1 rounded-lg shrink-0 cursor-pointer ${
                isNightMode
                  ? 'hover:bg-slate-800 text-slate-400'
                  : 'hover:bg-slate-100 text-slate-500'
              }`}
              aria-label="ปิดรายละเอียด"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-200/20">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepBuilding(-1)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  isNightMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>ก่อนหน้า</span>
              </button>
              <button
                type="button"
                onClick={() => handleStepBuilding(1)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  isNightMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>ถัดไป</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleOverview}
              className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium cursor-pointer"
            >
              กลับภาพรวมโรงเรียน
            </button>
          </div>
        </div>
      ) : (
        /* Subtle Bottom Interaction Hint */
        <div
          className={`pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-lg border text-[11px] whitespace-nowrap ${panelSurface}`}
        >
          ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกป้ายชื่อหรือตัวอาคารเพื่อเข้าไปดูใกล้ๆ
        </div>
      )}
    </div>
  );
}
