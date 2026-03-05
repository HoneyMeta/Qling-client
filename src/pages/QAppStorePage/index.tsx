// QApp Store 涓婚〉闈㈢粍浠?
import { useState, useEffect, useCallback } from 'react';
import { t } from '../../utils/i18n';
import { useApp, useAuth } from '../../contexts';
import type { StoreApp, StoreTag, SortBy, StorePagination } from './types';
import './QAppStorePage.css';

// 棰勮鏍囩
const PRESET_TAGS: StoreTag[] = [
  { id: 'tool', name: () => t('tag_tool') || '宸ュ叿', icon: '馃敡' },
  { id: 'efficiency', name: () => t('tag_efficiency') || '鏁堢巼', icon: '鈿? },
  { id: 'game', name: () => t('tag_game') || '娓告垙', icon: '馃幃' },
  { id: 'system', name: () => t('tag_system') || '绯荤粺绠＄悊', icon: '馃捇' },
  { id: 'ai', name: () => t('tag_ai') || 'AI', icon: '馃' },
  { id: 'media', name: () => t('tag_media') || '濯掍綋', icon: '馃幀' },
  { id: 'office', name: () => t('tag_office') || '鍔炲叕', icon: '馃搳' },
  { id: 'learning', name: () => t('tag_learning') || '瀛︿範', icon: '馃摎' },
  { id: 'life', name: () => t('tag_life') || '鐢熸椿', icon: '馃彔' },
  { id: 'dev', name: () => t('tag_dev') || '寮€鍙?, icon: '馃懆鈥嶐煉? },
  { id: 'design', name: () => t('tag_design') || '璁捐', icon: '馃帹' },
  { id: 'other', name: () => t('tag_other') || '鍏朵粬', icon: '馃摝' },
];

interface QAppStorePageProps {
  onBack?: () => void;
}

export function QAppStorePage({ onBack }: QAppStorePageProps) {
  const { loadApps: refreshMainApps } = useApp();
  const { user } = useAuth();
  const [apps, setApps] = useState<StoreApp[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortBy>('downloads');
  const [pagination, setPagination] = useState<StorePagination>({
    page: 1,
    pageSize: 12,
    total: 0,
    totalPages: 1,
  });
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);

  // API 璇锋眰
  const apiRequest = useCallback(async (endpoint: string, options: RequestInit = {}) => {
    const baseUrl = (window as any).qlingAuth?.getServerUrl?.() || import.meta.env.VITE_API_URL || 'http://localhost:4000';
    const token = (window as any).qlingAuth?.getAccessToken?.();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || '璇锋眰澶辫触');
    }

    return data;
  }, []);

  // 鍔犺浇搴旂敤鍒楄〃
  const loadApps = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: String(pagination.page),
        pageSize: String(pagination.pageSize),
        sortBy,
        status: 'APPROVED',
      });

      if (searchQuery) {
        params.append('search', searchQuery);
      }

      if (selectedTags.length > 0) {
        params.append('tags', selectedTags.join(','));
      }

      const result = await apiRequest(`/api/qapps?${params}`);

      setApps(result.data || []);
      setPagination((prev) => ({
        ...prev,
        total: result.pagination?.total || 0,
        totalPages: result.pagination?.totalPages || 1,
      }));
    } catch (err: any) {
      console.error('鍔犺浇搴旂敤澶辫触:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiRequest, pagination.page, pagination.pageSize, sortBy, searchQuery, selectedTags]);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  // 鎼滅储闃叉姈
  useEffect(() => {
    const timer = setTimeout(() => {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 鏍囩鍒囨崲
  const handleTagToggle = (tagId: string) => {
    setSelectedTags((prev) => {
      const index = prev.indexOf(tagId);
      if (index === -1) {
        return [...prev, tagId];
      } else {
        return prev.filter((t) => t !== tagId);
      }
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // 娓呴櫎鏍囩绛涢€?  const handleClearTags = () => {
    setSelectedTags([]);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // 鎺掑簭鍙樻洿
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSortBy(e.target.value as SortBy);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // 鍒嗛〉
  const handlePageChange = (page: number) => {
    if (page < 1 || page > pagination.totalPages) return;
    setPagination((prev) => ({ ...prev, page }));
  };

  // 鏌ョ湅搴旂敤璇︽儏
  const handleAppClick = async (appId: string) => {
    try {
      const result = await apiRequest(`/api/qapps/${appId}`);
      setSelectedApp(result.data);
    } catch (err: any) {
      console.error('鍔犺浇搴旂敤璇︽儏澶辫触:', err);
      alert(err.message);
    }
  };

  // 瀹夎搴旂敤
  const handleInstall = async (app: StoreApp) => {
    try {
      // 淇濆瓨鍒版湰鍦?      const customApps = JSON.parse(localStorage.getItem('custom-apps') || '[]');

      // 妫€鏌ユ槸鍚﹀凡瀹夎锛堥€氳繃storeId妫€鏌ワ紝閬垮厤ID鍐茬獊锛?      const existingIndex = customApps.findIndex(
        (a: any) => a.storeId === app.id
      );

      // 鐢熸垚鍞竴鐨勬湰鍦癐D锛氬鏋滃凡瀹夎鍒欎繚鎸佸師ID锛屽惁鍒欎娇鐢╯toreId
      const localId = existingIndex !== -1
        ? customApps[existingIndex].id
        : `store-${app.id}`;

      const appData = {
        id: localId,
        name: app.name,
        icon: app.icon,
        description: app.description,
        customHtml: app.htmlContent,
        useCustomUI: true,
        version: app.version,
        storeId: app.id,  // 淇濆瓨骞垮満搴旂敤ID
        author: app.author?.username || 'Unknown',  // 淇濆瓨浣滆€呭悕
        authorId: app.author?.id,  // 淇濆瓨浣滆€匢D锛堢敤浜庢潈闄愬垽鏂級
        tags: app.tags || [],
        updatedAt: new Date().toISOString(),
      };

      if (existingIndex !== -1) {
        // 鏇存柊宸插畨瑁呯殑搴旂敤
        customApps[existingIndex] = {
          ...customApps[existingIndex],
          ...appData,
        };
      } else {
        // 鏂板畨瑁?        customApps.push({
          ...appData,
          createdAt: new Date().toISOString(),
        });
      }

      localStorage.setItem('custom-apps', JSON.stringify(customApps));

      // 澧炲姞涓嬭浇璁℃暟
      try {
        await apiRequest(`/api/qapps/${app.id}/download`, { method: 'POST' });
      } catch (e) {
        console.warn('鏇存柊涓嬭浇璁℃暟澶辫触:', e);
      }

      // 鍒锋柊搴旂敤鍒楄〃
      await refreshMainApps();

      setSelectedApp(null);
      alert(t('install_success') || `"${app.name}" 瀹夎鎴愬姛锛乣);
    } catch (err: any) {
      console.error('瀹夎澶辫触:', err);
      alert(err.message);
    }
  };

  // 鍏抽棴璇︽儏寮圭獥
  const handleCloseDetail = () => {
    setSelectedApp(null);
  };

  // 娓叉煋鍒嗛〉
  const renderPagination = () => {
    if (pagination.totalPages <= 1) return null;

    const pages: (number | string)[] = [];
    for (let i = 1; i <= pagination.totalPages; i++) {
      if (
        i === 1 ||
        i === pagination.totalPages ||
        (i >= pagination.page - 2 && i <= pagination.page + 2)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }

    return (
      <div className="store-pagination">
        <button
          className="page-btn"
          disabled={pagination.page === 1}
          onClick={() => handlePageChange(pagination.page - 1)}
        >
          鈫?{t('prev') || '涓婁竴椤?}
        </button>
        {pages.map((p, i) =>
          p === '...' ? (
            <span key={i} className="page-ellipsis">
              ...
            </span>
          ) : (
            <button
              key={i}
              className={`page-btn ${p === pagination.page ? 'active' : ''}`}
              onClick={() => handlePageChange(p as number)}
            >
              {p}
            </button>
          )
        )}
        <button
          className="page-btn"
          disabled={pagination.page === pagination.totalPages}
          onClick={() => handlePageChange(pagination.page + 1)}
        >
          {t('next') || '涓嬩竴椤?} 鈫?        </button>
      </div>
    );
  };

  // HTML 杞箟
  const escapeHtml = (str: string) => {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  return (
    <div className="qapp-store-page">
      <div className="store-header">
        <div className="header-left">
          <button className="back-btn" onClick={onBack}>
            鈫?{t('back') || '杩斿洖'}
          </button>
          <h2>{t('store_title') || 'Q 搴旂敤骞垮満'}</h2>
        </div>
        <div className="header-right">
          <div className="search-box">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('store_search_placeholder') || '鎼滅储搴旂敤...'}
            />
            <span className="search-icon">馃攳</span>
          </div>
          <select className="sort-select" value={sortBy} onChange={handleSortChange}>
            <option value="downloads">{t('sort_downloads') || '涓嬭浇閲?}</option>
            <option value="rating">{t('sort_rating') || '璇勫垎'}</option>
            <option value="createdAt">{t('sort_newest') || '鏈€鏂?}</option>
          </select>
        </div>
      </div>

      <div className="store-tags-container">
        <button
          className={`store-tag-btn ${selectedTags.length === 0 ? 'active' : ''}`}
          onClick={handleClearTags}
        >
          {t('all') || '鍏ㄩ儴'}
        </button>
        {PRESET_TAGS.map((tag) => (
          <button
            key={tag.id}
            className={`store-tag-btn ${selectedTags.includes(tag.id) ? 'active' : ''}`}
            onClick={() => handleTagToggle(tag.id)}
          >
            <span className="tag-icon">{tag.icon}</span>
            <span className="tag-name">{tag.name()}</span>
          </button>
        ))}
      </div>

      <div className="store-content">
        {loading && (
          <div className="store-loading">{t('loading') || '鍔犺浇涓?..'}</div>
        )}

        {error && (
          <div className="store-error">
            <p>
              {t('store_load_failed') || '鍔犺浇澶辫触'}: {error}
            </p>
            <button className="retry-btn" onClick={loadApps}>
              {t('retry') || '閲嶈瘯'}
            </button>
          </div>
        )}

        {!loading && !error && apps.length === 0 && (
          <div className="store-empty">
            <p>{t('store_no_apps') || '鏆傛棤搴旂敤'}</p>
          </div>
        )}

        {!loading && !error && apps.length > 0 && (
          <>
            <div className="store-apps-grid">
              {apps.map((app) => (
                <div
                  key={app.id}
                  className="store-app-card"
                  onClick={() => handleAppClick(app.id)}
                >
                  <div className="app-card-icon">
                    {app.icon?.startsWith('data:') ? (
                      <img src={app.icon} alt={escapeHtml(app.name)} className="app-icon-img" />
                    ) : (
                      <span className="app-icon-emoji">{app.icon || '馃摝'}</span>
                    )}
                  </div>
                  <div className="app-card-info">
                    <h4 className="app-card-name">{escapeHtml(app.name)}</h4>
                    <p className="app-card-desc">
                      {escapeHtml(app.description?.slice(0, 60) || '')}
                    </p>
                    <div className="app-card-tags">
                      {(app.tags || []).slice(0, 3).map((tag) => {
                        const preset = PRESET_TAGS.find(
                          (t) => t.id === tag || t.name() === tag
                        );
                        return (
                          <span key={tag} className="app-tag">
                            {preset?.icon || ''} {preset?.name() || tag}
                          </span>
                        );
                      })}
                    </div>
                    <div className="app-card-meta">
                      <span className="app-downloads">猬囷笍 {app.downloads || 0}</span>
                      <span className="app-rating">猸?{app.rating?.toFixed(1) || '0.0'}</span>
                      <span className="app-author">馃懁 {app.author?.username || '鏈煡'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {renderPagination()}
          </>
        )}
      </div>

      {/* 搴旂敤璇︽儏寮圭獥 */}
      {selectedApp && (
        <div className="store-detail-modal" onClick={handleCloseDetail}>
          <div className="store-detail-content" onClick={(e) => e.stopPropagation()}>
            <button className="store-detail-close" onClick={handleCloseDetail}>
              脳
            </button>

            <div className="store-detail-header">
              <div className="detail-icon">
                {selectedApp.icon?.startsWith('data:') ? (
                  <img
                    src={selectedApp.icon}
                    alt={escapeHtml(selectedApp.name)}
                    className="detail-icon-img"
                  />
                ) : (
                  <span className="detail-icon-emoji">{selectedApp.icon || '馃摝'}</span>
                )}
              </div>
              <div className="detail-info">
                <h2>{escapeHtml(selectedApp.name)}</h2>
                <p className="detail-author">
                  馃懁 {selectedApp.author?.username || '鏈煡'} 路 v{selectedApp.version || '1.0.0'}
                </p>
                <div className="detail-tags">
                  {(selectedApp.tags || []).map((tag) => {
                    const preset = PRESET_TAGS.find((t) => t.id === tag || t.name() === tag);
                    return (
                      <span key={tag} className="detail-tag">
                        {preset?.icon || ''} {preset?.name() || tag}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="store-detail-stats">
              <div className="stat-item">
                <span className="stat-value">{selectedApp.downloads || 0}</span>
                <span className="stat-label">{t('downloads') || '涓嬭浇'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">猸?{selectedApp.rating?.toFixed(1) || '0.0'}</span>
                <span className="stat-label">{t('rating') || '璇勫垎'}</span>
              </div>
            </div>

            <div className="store-detail-desc">
              <h4>{t('description') || '鎻忚堪'}</h4>
              <p>{escapeHtml(selectedApp.description || '鏆傛棤鎻忚堪')}</p>
            </div>

            <div className="store-detail-actions">
              <button className="install-btn" onClick={() => handleInstall(selectedApp)}>
                猬囷笍 {t('install') || '瀹夎'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QAppStorePage;

