// 系统监控组件 - 完整版
// 迁移自: ai-desktop-assistant/src/scripts/app.js

import { useState, useEffect, useRef, useCallback } from 'react';
import { t } from '../../../utils';
import './SystemMonitor.css';

interface CpuInfo {
  model: string;
  cores: number;
  speed: number;
}

interface MemoryInfo {
  used: number;
  total: number;
  free: number;
  percent: number;
}

interface SystemInfo {
  cpu: CpuInfo;
  memory: MemoryInfo;
  uptime: number;
}

interface DiskInfo {
  name: string;
  total: number;
  used: number;
  free: number;
  percent: number;
}

interface NetworkInfo {
  name: string;
  ip: string;
  mac: string;
}

interface NetworkSpeed {
  upload: number;
  download: number;
}

interface DiskIOSpeed {
  read: number;
  write: number;
}

interface GpuInfo {
  name: string;
  usage: number;
  memory: { used: number; total: number };
}

type ExpandedItem = 'cpu' | 'memory' | 'disk' | 'network' | 'gpu' | null;

export function SystemMonitor() {
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [cpuUsage, setCpuUsage] = useState(0);
  const [cpuSpeed, setCpuSpeed] = useState(0);
  const [cpuHistory, setCpuHistory] = useState<number[]>(new Array(40).fill(0));
  const [memoryHistory, setMemoryHistory] = useState<number[]>(new Array(60).fill(0));
  const [disks, setDisks] = useState<DiskInfo[]>([]);
  const [diskIOSpeed, setDiskIOSpeed] = useState<DiskIOSpeed>({ read: 0, write: 0 });
  const [diskReadHistory, setDiskReadHistory] = useState<number[]>(new Array(60).fill(0));
  const [diskWriteHistory, setDiskWriteHistory] = useState<number[]>(new Array(60).fill(0));
  const [networks, setNetworks] = useState<NetworkInfo[]>([]);
  const [networkSpeed, setNetworkSpeed] = useState<NetworkSpeed>({ upload: 0, download: 0 });
  const [netDownloadHistory, setNetDownloadHistory] = useState<number[]>(new Array(60).fill(0));
  const [netUploadHistory, setNetUploadHistory] = useState<number[]>(new Array(60).fill(0));
  const [gpuInfo, setGpuInfo] = useState<GpuInfo | null>(null);
  const [gpuHistory, setGpuHistory] = useState<number[]>(new Array(40).fill(0));
  const [expandedItem, setExpandedItem] = useState<ExpandedItem>(null);
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);

  const cpuCanvasRef = useRef<HTMLCanvasElement>(null);
  const gpuCanvasRef = useRef<HTMLCanvasElement>(null);
  const cpuLargeCanvasRef = useRef<HTMLCanvasElement>(null);
  const memoryLargeCanvasRef = useRef<HTMLCanvasElement>(null);
  const diskLargeCanvasRef = useRef<HTMLCanvasElement>(null);
  const networkLargeCanvasRef = useRef<HTMLCanvasElement>(null);
  const gpuLargeCanvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<number | null>(null);
  const statsCounterRef = useRef(0);

  // 设置高DPI Canvas
  const setupHiDPICanvas = useCallback((canvas: HTMLCanvasElement, width: number, height: number) => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    return ctx;
  }, []);

  // 绘制迷你图表
  const drawMiniChart = useCallback((canvas: HTMLCanvasElement | null, data: number[], color: string) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 绘制背景网格
    ctx.strokeStyle = color + '1A';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 绘制填充区域
    ctx.fillStyle = color + '33';
    ctx.beginPath();
    ctx.moveTo(0, h);
    data.forEach((val, i) => {
      const x = (w / (data.length - 1)) * i;
      const y = h - (val / 100) * h;
      ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // 绘制线条
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach((val, i) => {
      const x = (w / (data.length - 1)) * i;
      const y = h - (val / 100) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }, []);

  // 绘制大图表（单线）
  const drawLargeChart = useCallback((canvas: HTMLCanvasElement | null, data: number[], color: string, label: string) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // 背景网格
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 填充区域
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, color + '40');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, h);
    data.forEach((val, i) => {
      const x = (w / (data.length - 1)) * i;
      const y = h - (val / 100) * h;
      ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // 线条
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach((val, i) => {
      const x = (w / (data.length - 1)) * i;
      const y = h - (val / 100) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 标签
    ctx.fillStyle = '#666';
    ctx.font = '12px sans-serif';
    ctx.fillText(label, 8, 16);
  }, []);

  // 绘制双线图表（网络）
  const drawDualLineChart = useCallback((
    canvas: HTMLCanvasElement | null,
    data1: number[],
    data2: number[],
    color1: string,
    color2: string,
    label1: string,
    label2: string
  ) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // 找到最大值用于缩放
    const max1 = Math.max(...data1, 1);
    const max2 = Math.max(...data2, 1);
    const maxVal = Math.max(max1, max2);

    // 背景网格
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 绘制第一条线
    ctx.strokeStyle = color1;
    ctx.lineWidth = 2;
    ctx.beginPath();
    data1.forEach((val, i) => {
      const x = (w / (data1.length - 1)) * i;
      const y = h - (val / maxVal) * h * 0.9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 绘制第二条线
    ctx.strokeStyle = color2;
    ctx.beginPath();
    data2.forEach((val, i) => {
      const x = (w / (data2.length - 1)) * i;
      const y = h - (val / maxVal) * h * 0.9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 图例
    ctx.fillStyle = color1;
    ctx.fillRect(8, 8, 12, 12);
    ctx.fillStyle = '#666';
    ctx.font = '11px sans-serif';
    ctx.fillText(label1, 24, 18);

    ctx.fillStyle = color2;
    ctx.fillRect(80, 8, 12, 12);
    ctx.fillStyle = '#666';
    ctx.fillText(label2, 96, 18);
  }, []);

  // 格式化速度
  const formatSpeed = useCallback((bytesPerSec: number) => {
    if (bytesPerSec < 1024) return bytesPerSec.toFixed(0) + ' B/s';
    if (bytesPerSec < 1024 * 1024) return (bytesPerSec / 1024).toFixed(1) + ' KB/s';
    return (bytesPerSec / (1024 * 1024)).toFixed(1) + ' MB/s';
  }, []);

  // 格式化内存
  const formatMemory = useCallback((bytes: number) => {
    const gb = bytes / (1024 * 1024 * 1024);
    return gb.toFixed(1);
  }, []);

  // 格式化运行时间
  const formatUptime = useCallback((seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}天 ${hours}:${mins.toString().padStart(2, '0')}`;
    return `${hours}:${mins.toString().padStart(2, '0')}:${(seconds % 60).toFixed(0).padStart(2, '0')}`;
  }, []);

  // 缩短GPU名称
  const shortenGpuName = useCallback((name: string) => {
    if (!name) return '--';
    return name
      .replace(/NVIDIA GeForce /i, '')
      .replace(/AMD Radeon /i, '')
      .replace(/Intel\(R\) /i, '')
      .replace(/Graphics/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 20);
  }, []);

  // 更新系统状态
  const updateSystemStats = useCallback(async () => {
    try {
      // 高频更新 (每2秒)

      // CPU使用率
      const cpuData = await window.electronAPI?.getCpuUsage?.();
      if (cpuData) {
        setCpuUsage(cpuData.usage);
        setCpuSpeed(cpuData.speed);
        setCpuHistory(prev => {
          const newHistory = [...prev, cpuData.usage];
          if (newHistory.length > 40) newHistory.shift();
          return newHistory;
        });
      }

      // 系统信息（内存）
      const stats = await window.electronAPI?.getSystemStats?.();
      if (stats) {
        setSystemInfo(stats);
        setMemoryHistory(prev => {
          const newHistory = [...prev, stats.memory.percent];
          if (newHistory.length > 60) newHistory.shift();
          return newHistory;
        });
      }

      // 网络速度
      const netSpeed = await window.electronAPI?.getNetworkSpeed?.();
      if (netSpeed) {
        setNetworkSpeed(netSpeed);
        setNetDownloadHistory(prev => {
          const newHistory = [...prev, netSpeed.download];
          if (newHistory.length > 60) newHistory.shift();
          return newHistory;
        });
        setNetUploadHistory(prev => {
          const newHistory = [...prev, netSpeed.upload];
          if (newHistory.length > 60) newHistory.shift();
          return newHistory;
        });
      }

      // 磁盘IO速度
      const diskIO = await window.electronAPI?.getDiskIO?.();
      if (diskIO) {
        setDiskIOSpeed(diskIO);
        setDiskReadHistory(prev => {
          const newHistory = [...prev, diskIO.read];
          if (newHistory.length > 60) newHistory.shift();
          return newHistory;
        });
        setDiskWriteHistory(prev => {
          const newHistory = [...prev, diskIO.write];
          if (newHistory.length > 60) newHistory.shift();
          return newHistory;
        });
      }

      // GPU信息
      const gpu = await window.electronAPI?.getGpuInfo?.();
      if (gpu) {
        setGpuInfo(gpu);
        setGpuHistory(prev => {
          const newHistory = [...prev, gpu.usage || 0];
          if (newHistory.length > 40) newHistory.shift();
          return newHistory;
        });
      }

      // 低频更新 (每10秒)
      statsCounterRef.current++;
      if (statsCounterRef.current % 5 === 0) {
        // 磁盘信息
        const diskData = await window.electronAPI?.getDiskUsage?.();
        if (diskData) {
          setDisks(diskData);
        }

        // 网络接口信息
        const netData = await window.electronAPI?.getNetworkStats?.();
        if (netData) {
          setNetworks(netData);
        }
      }
    } catch (err) {
      console.error('更新系统状态失败:', err);
    }
  }, []);

  // 初始化Canvas
  useEffect(() => {
    if (cpuCanvasRef.current) {
      setupHiDPICanvas(cpuCanvasRef.current, 80, 50);
    }
    if (gpuCanvasRef.current) {
      setupHiDPICanvas(gpuCanvasRef.current, 80, 50);
    }
  }, [setupHiDPICanvas]);

  // 启动监控
  useEffect(() => {
    updateSystemStats();
    intervalRef.current = window.setInterval(updateSystemStats, 2000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [updateSystemStats]);

  // 绘制CPU图表
  useEffect(() => {
    drawMiniChart(cpuCanvasRef.current, cpuHistory, '#4096ff');
  }, [cpuHistory, drawMiniChart]);

  // 绘制GPU图表
  useEffect(() => {
    drawMiniChart(gpuCanvasRef.current, gpuHistory, '#9254de');
  }, [gpuHistory, drawMiniChart]);

  // 绘制展开的大图表
  useEffect(() => {
    if (expandedItem === 'cpu' && cpuLargeCanvasRef.current) {
      drawLargeChart(cpuLargeCanvasRef.current, cpuHistory, '#4096ff', 'CPU使用率');
    } else if (expandedItem === 'memory' && memoryLargeCanvasRef.current) {
      drawLargeChart(memoryLargeCanvasRef.current, memoryHistory, '#722ed1', '内存使用率');
    } else if (expandedItem === 'disk' && diskLargeCanvasRef.current) {
      drawDualLineChart(diskLargeCanvasRef.current, diskReadHistory, diskWriteHistory, '#52c41a', '#faad14', '读取', '写入');
    } else if (expandedItem === 'network' && networkLargeCanvasRef.current) {
      drawDualLineChart(networkLargeCanvasRef.current, netDownloadHistory, netUploadHistory, '#eb2f96', '#13c2c2', '下载', '上传');
    } else if (expandedItem === 'gpu' && gpuLargeCanvasRef.current) {
      drawLargeChart(gpuLargeCanvasRef.current, gpuHistory, '#9254de', 'GPU使用率');
    }
  }, [expandedItem, cpuHistory, memoryHistory, diskReadHistory, diskWriteHistory, netDownloadHistory, netUploadHistory, gpuHistory, drawLargeChart, drawDualLineChart]);

  // 切换展开项
  const toggleExpand = useCallback((item: ExpandedItem) => {
    setExpandedItem(prev => prev === item ? null : item);
  }, []);

  // 切换面板展开/收起
  const togglePanel = useCallback(() => {
    setIsPanelExpanded(prev => !prev);
    if (isPanelExpanded) {
      setExpandedItem(null);
    }
  }, [isPanelExpanded]);

  // 获取内存条颜色
  const getMemoryBarColor = useCallback((percent: number) => {
    if (percent > 80) return 'linear-gradient(90deg, #ff4d4f, #ff7875)';
    if (percent > 60) return 'linear-gradient(90deg, #faad14, #ffc53d)';
    return 'linear-gradient(90deg, var(--primary-400, #667eea), var(--primary-500, #764ba2))';
  }, []);

  // 获取磁盘条颜色
  const getDiskBarColor = useCallback((percent: number) => {
    if (percent > 90) return '#ff4d4f';
    if (percent > 70) return '#faad14';
    return '#52c41a';
  }, []);

  if (!systemInfo) {
    return null;
  }

  const mainDisk = disks[0];
  const mainNetwork = networks[0];

  return (
    <div className={`system-monitor-panel ${isPanelExpanded ? 'expanded' : 'collapsed'}`}>
      {/* 收起状态 - 只显示图标 */}
      {!isPanelExpanded && (
        <div className="monitor-icons">
          <div className="monitor-icon-item" title={`CPU: ${cpuUsage}%`} onClick={togglePanel}>
            <div className="icon-wrapper cpu-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="6" y="6" width="12" height="12" rx="1" stroke="currentColor" strokeWidth="2"/>
                <path d="M9 3V6M12 3V6M15 3V6M9 18V21M12 18V21M15 18V21M3 9H6M3 12H6M3 15H6M18 9H21M18 12H21M18 15H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span className="icon-value">{cpuUsage}%</span>
            </div>
          </div>

          <div className="monitor-icon-item" title={`内存: ${systemInfo.memory.percent}%`} onClick={togglePanel}>
            <div className="icon-wrapper memory-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="4" y="6" width="16" height="12" rx="1" stroke="currentColor" strokeWidth="2"/>
                <path d="M8 10V14M12 10V14M16 10V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span className="icon-value">{systemInfo.memory.percent}%</span>
            </div>
          </div>

          <div className="monitor-icon-item" title={`磁盘IO - 读:${formatSpeed(diskIOSpeed.read)} 写:${formatSpeed(diskIOSpeed.write)}`} onClick={togglePanel}>
            <div className="icon-wrapper disk-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2"/>
                <circle cx="12" cy="12" r="2" fill="currentColor"/>
              </svg>
              <span className="icon-value-small">
                ↓{formatSpeed(diskIOSpeed.read)}
              </span>
            </div>
          </div>

          <div className="monitor-icon-item" title="网络" onClick={togglePanel}>
            <div className="icon-wrapper network-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="2" fill="currentColor"/>
                <path d="M8.5 8.5C9.88 7.12 11.88 6.5 14 7M15.5 15.5C14.12 16.88 12.12 17.5 10 16.5M7 12C7 9.24 9.24 7 12 7M17 12C17 14.76 14.76 17 12 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span className="icon-value-small">↓{formatSpeed(networkSpeed.download)}</span>
            </div>
          </div>

          {gpuInfo && (
            <div className="monitor-icon-item" title={`GPU: ${gpuInfo.usage}%`} onClick={togglePanel}>
              <div className="icon-wrapper gpu-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="8" width="18" height="10" rx="1" stroke="currentColor" strokeWidth="2"/>
                  <path d="M7 11H9M7 14H9M11 11H13M11 14H13M15 11H17M15 14H17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                <span className="icon-value">{gpuInfo.usage}%</span>
              </div>
            </div>
          )}

          <button className="expand-toggle-btn" onClick={togglePanel} title="展开监控面板">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      )}

      {/* 展开状态 - 显示完整信息 */}
      {isPanelExpanded && (
        <div className="monitor-expanded">
          <div className="monitor-header">
            <h3>系统监控</h3>
            <button className="collapse-btn" onClick={togglePanel} title="收起">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>

          <div className="monitor-items">{/* CPU */}
      <div
        className={`monitor-item expandable ${expandedItem === 'cpu' ? 'expanded' : ''}`}
        onClick={() => toggleExpand('cpu')}
        role="button"
        tabIndex={0}
        aria-expanded={expandedItem === 'cpu'}
      >
        <div className="monitor-summary">
          <div className="monitor-chart">
            <canvas ref={cpuCanvasRef} width={80} height={50} />
          </div>
          <div className="monitor-info">
            <div className="monitor-title">CPU</div>
            <div className="monitor-value">
              <span>{cpuUsage}%</span>
              <span className="monitor-speed">{(cpuSpeed / 1000).toFixed(2)} GHz</span>
            </div>
          </div>
          <div className="monitor-expand-icon">▼</div>
        </div>
        {expandedItem === 'cpu' && (
          <div className="monitor-details">
            <div className="detail-chart-large">
              <canvas ref={cpuLargeCanvasRef} width={320} height={100} />
            </div>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">{t('cpu_model') || '型号'}</span>
                <span className="detail-value">{systemInfo.cpu.model}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{t('cpu_cores') || '核心'}</span>
                <span className="detail-value">{systemInfo.cpu.cores}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{t('cpu_base_speed') || '基准速度'}</span>
                <span className="detail-value">{(systemInfo.cpu.speed / 1000).toFixed(2)} GHz</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{t('uptime') || '运行时间'}</span>
                <span className="detail-value">{formatUptime(systemInfo.uptime)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 内存 */}
      <div
        className={`monitor-item expandable ${expandedItem === 'memory' ? 'expanded' : ''}`}
        onClick={() => toggleExpand('memory')}
        role="button"
        tabIndex={0}
        aria-expanded={expandedItem === 'memory'}
      >
        <div className="monitor-summary">
          <div className="monitor-chart">
            <div className="memory-bar-mini">
              <div
                className="memory-bar-fill-mini"
                style={{
                  width: `${systemInfo.memory.percent}%`,
                  background: getMemoryBarColor(systemInfo.memory.percent)
                }}
              />
            </div>
          </div>
          <div className="monitor-info">
            <div className="monitor-title">{t('monitor_memory') || '内存'}</div>
            <div className="monitor-value">
              <span>{formatMemory(systemInfo.memory.used)}/{formatMemory(systemInfo.memory.total)} GB</span>
            </div>
            <div className="monitor-percent">({systemInfo.memory.percent}%)</div>
          </div>
          <div className="monitor-expand-icon">▼</div>
        </div>
        {expandedItem === 'memory' && (
          <div className="monitor-details">
            <div className="detail-chart-large">
              <canvas ref={memoryLargeCanvasRef} width={320} height={100} />
            </div>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">{t('mem_available') || '可用'}</span>
                <span className="detail-value">{formatMemory(systemInfo.memory.free)} GB</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{t('mem_cached') || '已缓存'}</span>
                <span className="detail-value">--</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 磁盘IO */}
      <div
        className={`monitor-item expandable ${expandedItem === 'disk' ? 'expanded' : ''}`}
        onClick={() => toggleExpand('disk')}
        role="button"
        tabIndex={0}
        aria-expanded={expandedItem === 'disk'}
      >
        <div className="monitor-summary">
          <div className="monitor-chart">
            <div className="network-icon">💾</div>
          </div>
          <div className="monitor-info">
            <div className="monitor-title">{t('monitor_disk') || '磁盘IO'}</div>
            <div className="monitor-value">{mainDisk?.name || 'C:'}</div>
            <div className="monitor-sub">
              <span className="io-label">↓</span>{formatSpeed(diskIOSpeed.read)}
              <span className="io-label" style={{ marginLeft: 8 }}>↑</span>{formatSpeed(diskIOSpeed.write)}
            </div>
          </div>
          <div className="monitor-expand-icon">▼</div>
        </div>
        {expandedItem === 'disk' && (
          <div className="monitor-details">
            <div className="detail-chart-large">
              <canvas ref={diskLargeCanvasRef} width={320} height={100} />
            </div>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">{t('disk_read') || '读取速度'}</span>
                <span className="detail-value">{formatSpeed(diskIOSpeed.read)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{t('disk_write') || '写入速度'}</span>
                <span className="detail-value">{formatSpeed(diskIOSpeed.write)}</span>
              </div>
            </div>
            {disks.length > 0 && (
              <div className="disks-list" style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, color: '#94A3B8', marginBottom: 8 }}>磁盘使用情况</div>
                {disks.map(disk => (
                  <div key={disk.name} className="disk-item">
                    <div className="disk-item-icon">💾</div>
                    <div className="disk-item-info">
                      <div className="disk-item-name">{disk.name}</div>
                      <div className="disk-item-size">
                        {(disk.used / (1024 * 1024 * 1024)).toFixed(1)} / {(disk.total / (1024 * 1024 * 1024)).toFixed(0)} GB
                      </div>
                    </div>
                    <div className="disk-item-bar">
                      <div
                        className="disk-item-bar-fill"
                        style={{ width: `${disk.percent}%`, background: getDiskBarColor(disk.percent) }}
                      />
                    </div>
                    <div className="disk-item-percent">{disk.percent}%</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 网络 */}
      <div
        className={`monitor-item expandable ${expandedItem === 'network' ? 'expanded' : ''}`}
        onClick={() => toggleExpand('network')}
        role="button"
        tabIndex={0}
        aria-expanded={expandedItem === 'network'}
      >
        <div className="monitor-summary">
          <div className="monitor-chart">
            <div className="network-icon">🌐</div>
          </div>
          <div className="monitor-info">
            <div className="monitor-title">{t('monitor_network') || '网络'}</div>
            <div className="monitor-value">{mainNetwork?.name || '--'}</div>
            <div className="monitor-sub">
              <span className="io-label">↓</span>{formatSpeed(networkSpeed.download)}
              <span className="io-label" style={{ marginLeft: 8 }}>↑</span>{formatSpeed(networkSpeed.upload)}
            </div>
          </div>
          <div className="monitor-expand-icon">▼</div>
        </div>
        {expandedItem === 'network' && (
          <div className="monitor-details">
            <div className="detail-chart-large">
              <canvas ref={networkLargeCanvasRef} width={320} height={100} />
            </div>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">IP</span>
                <span className="detail-value">{mainNetwork?.ip || '--'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{t('net_interface') || '接口'}</span>
                <span className="detail-value">{mainNetwork?.name || '--'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* GPU */}
      {gpuInfo && (
        <div
          className={`monitor-item expandable ${expandedItem === 'gpu' ? 'expanded' : ''}`}
          onClick={() => toggleExpand('gpu')}
          role="button"
          tabIndex={0}
          aria-expanded={expandedItem === 'gpu'}
        >
          <div className="monitor-summary">
            <div className="monitor-chart">
              <canvas ref={gpuCanvasRef} width={80} height={50} />
            </div>
            <div className="monitor-info">
              <div className="monitor-title">GPU</div>
              <div className="monitor-value"><span>{gpuInfo.usage}%</span></div>
              <div className="monitor-sub">{shortenGpuName(gpuInfo.name)}</div>
            </div>
            <div className="monitor-expand-icon">▼</div>
          </div>
          {expandedItem === 'gpu' && (
            <div className="monitor-details">
              <div className="detail-chart-large">
                <canvas ref={gpuLargeCanvasRef} width={320} height={100} />
              </div>
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">{t('gpu_name') || '型号'}</span>
                  <span className="detail-value">{gpuInfo.name}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">{t('gpu_memory') || '显存'}</span>
                  <span className="detail-value">
                    {gpuInfo.memory.total > 0
                      ? `${(gpuInfo.memory.total / (1024 * 1024 * 1024)).toFixed(0)} GB`
                      : '--'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SystemMonitor;
