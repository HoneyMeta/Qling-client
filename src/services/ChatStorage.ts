// 聊天存储服务 - 使用 IndexedDB 存储对话和图片
// 迁移自: ai-desktop-assistant/src/scripts/chat-storage.js

import type { Conversation, Message, ImageData } from '../types';

class ChatStorage {
  private dbName = 'QlingAIChat';
  private dbVersion = 1;
  private db: IDBDatabase | null = null;
  private readyPromise: Promise<void>;

  constructor() {
    this.readyPromise = this.init();
  }

  private init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = (event) => {
        console.error('Database error:', (event.target as IDBOpenDBRequest).error);
        reject((event.target as IDBOpenDBRequest).error);
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Conversations store
        if (!db.objectStoreNames.contains('conversations')) {
          const conversationStore = db.createObjectStore('conversations', { keyPath: 'id' });
          conversationStore.createIndex('updated_at', 'updated_at', { unique: false });
        }

        // Messages store
        if (!db.objectStoreNames.contains('messages')) {
          const messageStore = db.createObjectStore('messages', { keyPath: 'id' });
          messageStore.createIndex('conversationId', 'conversationId', { unique: false });
        }

        // Images store
        if (!db.objectStoreNames.contains('images')) {
          db.createObjectStore('images', { keyPath: 'id' });
        }
      };
    });
  }

  async ensureReady(): Promise<void> {
    await this.readyPromise;
  }

  generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // ==================== Conversations ====================

  async createConversation(title?: string, agentId: string = 'default'): Promise<Conversation> {
    await this.ensureReady();
    const conversation: Conversation = {
      id: this.generateId(),
      title: title || 'New Chat',
      agentId,
      created_at: Date.now(),
      updated_at: Date.now()
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['conversations'], 'readwrite');
      const store = transaction.objectStore('conversations');
      const request = store.add(conversation);

      request.onsuccess = () => resolve(conversation);
      request.onerror = () => reject(request.error);
    });
  }

  async getConversations(): Promise<Conversation[]> {
    await this.ensureReady();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['conversations'], 'readonly');
      const store = transaction.objectStore('conversations');
      const index = store.index('updated_at');
      const request = index.getAll();

      request.onsuccess = () => {
        // Sort manually because IndexedDB getAll might be ascending
        const results = request.result || [];
        results.sort((a, b) => b.updated_at - a.updated_at);
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    await this.ensureReady();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['conversations'], 'readonly');
      const store = transaction.objectStore('conversations');
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    await this.ensureReady();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['conversations'], 'readwrite');
      const store = transaction.objectStore('conversations');

      store.get(id).onsuccess = (event) => {
        const data = (event.target as IDBRequest).result;
        if (!data) {
          reject(new Error('Conversation not found'));
          return;
        }

        const updatedData = { ...data, ...updates, updated_at: Date.now() };
        const updateRequest = store.put(updatedData);

        updateRequest.onsuccess = () => resolve(updatedData);
        updateRequest.onerror = () => reject(updateRequest.error);
      };
    });
  }

  async deleteConversation(id: string): Promise<void> {
    await this.ensureReady();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['conversations', 'messages'], 'readwrite');

      // Delete conversation
      const convStore = transaction.objectStore('conversations');
      convStore.delete(id);

      // Delete associated messages
      const msgStore = transaction.objectStore('messages');
      const index = msgStore.index('conversationId');
      const request = index.openCursor(IDBKeyRange.only(id));

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  // ==================== Messages ====================

  async addMessage(conversationId: string, message: Omit<Message, 'id' | 'conversationId' | 'timestamp'>): Promise<Message> {
    await this.ensureReady();
    const msg: Message = {
      id: this.generateId(),
      conversationId,
      timestamp: Date.now(),
      ...message
    } as Message;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['messages', 'conversations'], 'readwrite');

      // Add message
      const msgStore = transaction.objectStore('messages');
      msgStore.add(msg);

      // Update conversation updated_at
      const convStore = transaction.objectStore('conversations');
      convStore.get(conversationId).onsuccess = (e) => {
        const conv = (e.target as IDBRequest).result;
        if (conv) {
          conv.updated_at = Date.now();
          // Auto-generate title if it's the first user message and title is default
          if (message.role === 'user' && (conv.title === 'New Chat' || !conv.title)) {
            const content = typeof message.content === 'string' ? message.content : '';
            conv.title = content.substring(0, 30) + (content.length > 30 ? '...' : '');
          }
          convStore.put(conv);
        }
      };

      transaction.oncomplete = () => resolve(msg);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    await this.ensureReady();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['messages'], 'readonly');
      const store = transaction.objectStore('messages');
      const index = store.index('conversationId');
      const request = index.getAll(IDBKeyRange.only(conversationId));

      request.onsuccess = () => {
        const results = request.result || [];
        results.sort((a, b) => a.timestamp - b.timestamp);
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  }

  // ==================== Images ====================

  async saveImage(blob: Blob): Promise<string> {
    await this.ensureReady();
    const id = this.generateId();
    const data: ImageData = {
      id,
      blob,
      created_at: Date.now()
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['images'], 'readwrite');
      const store = transaction.objectStore('images');
      const request = store.add(data);

      request.onsuccess = () => resolve(id);
      request.onerror = () => reject(request.error);
    });
  }

  async getImage(id: string): Promise<Blob | null> {
    await this.ensureReady();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['images'], 'readonly');
      const store = transaction.objectStore('images');
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result ? request.result.blob : null);
      request.onerror = () => reject(request.error);
    });
  }
}

// 导出单例实例
export const chatStorage = new ChatStorage();

// 默认导出类
export default ChatStorage;
