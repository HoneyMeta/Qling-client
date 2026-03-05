// 文件树组件
import { t } from '../../utils/i18n';
import type { AppContext } from '../../qapp/AppContext';
import type {
  DriveInfo,
  FileItem,
  SelectedItem,
  SizeCache
} from './types';

export class FileTreeComponent {
  private container: HTMLElement;
  private ctx: AppContext;
  private selectedPaths: Set<string> = new Set();
  private expandedPaths: Set<string> = new Set();
  private sizeCache: Map<string, SizeCache> = new Map();
  public onSelectionChange: (() => void) | null = null;
  private minFolderSizeMB: number = 100;

  constructor(container: HTMLElement, ctx: AppContext) {
    this.container = container;
    this.ctx = ctx;
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    if (bytes < 0) return '...';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
  }

  setMinFolderSize(sizeMB: number): void {
    this.minFolderSizeMB = sizeMB;
  }

  async init(): Promise<void> {
    this.container.innerHTML = `<div class="tree-loading">${t('disk_loading')}</div>`;
    this.sizeCache.clear();
    this.expandedPaths.clear();

    try {
      const drives = await this.ctx.fs.getDrives();
      this.container.innerHTML = '';

      drives.sort((a: DriveInfo, b: DriveInfo) => b.usedSize - a.usedSize);

      for (const drive of drives) {
        const node = this.createDriveNode(drive);
        this.container.appendChild(node);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.container.innerHTML = `<div class="tree-error">${t('disk_load_failed', { error: errorMessage })}</div>`;
    }
  }

  private createDriveNode(drive: DriveInfo): HTMLElement {
    const usedPercent = ((drive.usedSize / drive.totalSize) * 100).toFixed(1);

    const node = document.createElement('div');
    node.className = 'tree-node drive-node';
    node.innerHTML = `
      <div class="tree-item" data-path="${drive.path}">
        <span class="tree-toggle">▶</span>
        <input type="checkbox" class="tree-checkbox">
        <span class="tree-icon">💾</span>
        <span class="tree-name">${drive.name}</span>
        <span class="tree-size">${this.formatSize(drive.usedSize)} / ${this.formatSize(drive.totalSize)} (${usedPercent}%)</span>
        <div class="tree-progress">
          <div class="tree-progress-bar" style="width: ${usedPercent}%"></div>
        </div>
      </div>
      <div class="tree-children" style="display: none;"></div>
    `;

    this.bindNodeEvents(node, drive.path);
    return node;
  }

  private createItemNode(item: FileItem): HTMLElement {
    const node = document.createElement('div');
    node.className = 'tree-node';
    node.dataset.path = item.path;
    node.dataset.isDir = String(item.isDirectory);

    const icon = item.isDirectory ? '📁' : '📄';
    const sizeText = item.sizeCalculated ? this.formatSize(item.size) : '计算中...';

    node.innerHTML = `
      <div class="tree-item" data-path="${item.path}" data-is-dir="${item.isDirectory}">
        ${item.isDirectory ? '<span class="tree-toggle">▶</span>' : '<span class="tree-toggle-placeholder"></span>'}
        <input type="checkbox" class="tree-checkbox">
        <span class="tree-icon">${icon}</span>
        <span class="tree-name" title="${item.path}">${item.name}</span>
        <span class="tree-size" data-path="${item.path}">${sizeText}</span>
      </div>
      ${item.isDirectory ? '<div class="tree-children" style="display: none;"></div>' : ''}
    `;

    if (item.isDirectory) {
      this.bindNodeEvents(node, item.path);
    } else {
      this.bindCheckboxEvents(node, item.path);
    }

    return node;
  }

  private bindNodeEvents(node: HTMLElement, path: string): void {
    const toggle = node.querySelector(':scope > .tree-item > .tree-toggle');
    const treeItem = node.querySelector(':scope > .tree-item');

    if (toggle) {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleExpand(node, path);
      });
    }

    treeItem?.addEventListener('dblclick', () => {
      this.toggleExpand(node, path);
    });

    this.bindCheckboxEvents(node, path);
  }

  private bindCheckboxEvents(node: HTMLElement, path: string): void {
    const checkbox = node.querySelector(':scope > .tree-item > .tree-checkbox') as HTMLInputElement | null;

    checkbox?.addEventListener('change', (e) => {
      e.stopPropagation();
      if (checkbox.checked) {
        this.selectedPaths.add(path);
      } else {
        this.selectedPaths.delete(path);
      }
      this.updateChildCheckboxes(node, checkbox.checked);
      this.onSelectionChange?.();
    });
  }

  private updateChildCheckboxes(node: HTMLElement, checked: boolean): void {
    const children = node.querySelectorAll('.tree-children .tree-checkbox') as NodeListOf<HTMLInputElement>;
    children.forEach(cb => {
      cb.checked = checked;
      const treeItem = cb.closest('.tree-item') as HTMLElement | null;
      const path = treeItem?.dataset.path;
      if (path) {
        if (checked) {
          this.selectedPaths.add(path);
        } else {
          this.selectedPaths.delete(path);
        }
      }
    });
  }

  private async toggleExpand(node: HTMLElement, path: string): Promise<void> {
    const toggle = node.querySelector(':scope > .tree-item > .tree-toggle');
    const childrenContainer = node.querySelector(':scope > .tree-children') as HTMLElement | null;

    if (!childrenContainer || !toggle) return;

    if (this.expandedPaths.has(path)) {
      this.expandedPaths.delete(path);
      toggle.textContent = '▶';
      childrenContainer.style.display = 'none';
    } else {
      this.expandedPaths.add(path);
      toggle.textContent = '▼';
      childrenContainer.style.display = 'block';

      if (childrenContainer.children.length === 0 || childrenContainer.querySelector('.tree-loading-small')) {
        childrenContainer.innerHTML = `
          <div class="tree-loading-small">
            <span class="loading-spinner"></span>
            <span class="loading-text">${t('disk_scanning')}</span>
          </div>
        `;

        const result = await this.ctx.fs.readDir(path);

        if (result.success && result.items.length > 0) {
          await this.loadFolderContents(childrenContainer, result.items);
        } else if (result.items.length === 0) {
          childrenContainer.innerHTML = `<div class="tree-empty">${t('disk_empty_folder')}</div>`;
        } else {
          childrenContainer.innerHTML = `<div class="tree-error-small">${t('disk_access_denied')}</div>`;
        }
      }
    }
  }

  private async loadFolderContents(childrenContainer: HTMLElement, items: FileItem[]): Promise<void> {
    const folders = items.filter(i => i.isDirectory);
    const files = items.filter(i => !i.isDirectory);

    const loadingText = childrenContainer.querySelector('.loading-text');
    if (loadingText) {
      loadingText.textContent = t('disk_calculating', { current: 0, total: folders.length });
    }

    const minBytes = this.minFolderSizeMB * 1024 * 1024;

    // 创建临时节点映射
    const folderNodes = new Map<string, { node: HTMLElement; item: FileItem }>();
    childrenContainer.innerHTML = '';

    // 先创建所有文件夹节点，显示"计算中..."
    for (const item of folders) {
      item.size = -1;
      item.sizeCalculated = false;
      const itemNode = this.createItemNode(item);
      itemNode.style.display = 'none';
      childrenContainer.appendChild(itemNode);
      folderNodes.set(item.path, { node: itemNode, item });
    }

    // 添加文件节点
    files.sort((a, b) => b.size - a.size);
    for (const item of files) {
      const itemNode = this.createItemNode(item);
      childrenContainer.appendChild(itemNode);
    }

    // 添加加载提示
    const loadingHint = document.createElement('div');
    loadingHint.className = 'tree-loading-small';
    loadingHint.innerHTML = `
      <span class="loading-spinner"></span>
      <span class="loading-text">${t('disk_calculating', { current: 0, total: folders.length })}</span>
    `;
    childrenContainer.insertBefore(loadingHint, childrenContainer.firstChild);

    // 并行计算所有文件夹大小
    let completedCount = 0;
    const concurrency = 5;
    const folderQueue = [...folders];
    const folderData: Array<{ item: FileItem; size: number; truncated: boolean }> = [];

    const processFolder = async (): Promise<void> => {
      while (folderQueue.length > 0) {
        const item = folderQueue.shift();
        if (!item) break;

        try {
          const sizeResult = await this.ctx.fs.getFolderSize(item.path);
          const size = sizeResult.size;
          const truncated = sizeResult.truncated || false;
          this.sizeCache.set(item.path, { size, truncated });
          folderData.push({ item, size, truncated });

          const folderInfo = folderNodes.get(item.path);
          if (folderInfo) {
            const sizeSpan = folderInfo.node.querySelector('.tree-size');
            if (sizeSpan) {
              sizeSpan.textContent = truncated ? '>' + this.formatSize(size) : this.formatSize(size);
              if (truncated) {
                (sizeSpan as HTMLElement).title = t('disk_size_truncated') || 'File count too large, showing partial result';
              }
            }
            folderInfo.item.size = size;
            folderInfo.item.sizeCalculated = true;
            folderInfo.item.truncated = truncated;
          }

          completedCount++;
          const loadingTextEl = loadingHint.querySelector('.loading-text');
          if (loadingTextEl) {
            loadingTextEl.textContent = t('disk_calculating', { current: completedCount, total: folders.length });
          }
        } catch {
          completedCount++;
        }
      }
    };

    // 启动并发任务
    const workers: Promise<void>[] = [];
    for (let i = 0; i < Math.min(concurrency, folders.length); i++) {
      workers.push(processFolder());
    }
    await Promise.all(workers);

    // 移除加载提示
    loadingHint.remove();

    // 按大小重新排序显示的文件夹
    const visibleFolders = folderData.filter(f => f.size >= minBytes);
    const hiddenCount = folderData.length - visibleFolders.length;
    visibleFolders.sort((a, b) => b.size - a.size);

    // 先移除所有文件夹节点
    for (const [, folderInfo] of folderNodes) {
      if (folderInfo.node.parentNode) {
        folderInfo.node.remove();
      }
    }

    // 找到第一个文件节点作为插入参考点
    const firstFileNode = childrenContainer.querySelector('.tree-node');

    // 按从大到小的顺序重新插入可见的文件夹节点
    for (const { item } of visibleFolders) {
      const folderInfo = folderNodes.get(item.path);
      if (folderInfo) {
        folderInfo.node.style.display = '';
        childrenContainer.insertBefore(folderInfo.node, firstFileNode || null);
      }
    }

    // 添加隐藏提示
    if (hiddenCount > 0) {
      const hint = document.createElement('div');
      hint.className = 'tree-hidden-hint';
      hint.textContent = t('disk_hidden_hint', { count: hiddenCount, size: this.minFolderSizeMB });
      childrenContainer.appendChild(hint);
    }
  }

  getSelectedPaths(): string[] {
    return Array.from(this.selectedPaths);
  }

  getSelectedItems(): SelectedItem[] {
    const items: SelectedItem[] = [];
    for (const path of this.selectedPaths) {
      const cached = this.sizeCache.get(path);
      const size = cached?.size ?? 0;
      const truncated = cached?.truncated ?? false;
      items.push({ path, size, truncated });
    }
    return items;
  }

  clearSelection(): void {
    this.selectedPaths.clear();
    const checkboxes = this.container.querySelectorAll('.tree-checkbox') as NodeListOf<HTMLInputElement>;
    checkboxes.forEach(cb => cb.checked = false);
  }
}
