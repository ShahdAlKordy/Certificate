/**
 * Persistent storage layer using IndexedDB (handles thousands of certificates,
 * high-res logos, and custom templates seamlessly without 5MB localStorage limits).
 * Zero fake/dummy data is ever seeded.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'PremiumCertStudioDB';
  const DB_VERSION = 1;
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('certificates')) {
          const store = db.createObjectStore('certificates', { keyPath: 'certId' });
          store.createIndex('issuedAt', 'issuedAt', { unique: false });
          store.createIndex('programName', 'programName', { unique: false });
          store.createIndex('batchId', 'batchId', { unique: false });
        }
        if (!db.objectStoreNames.contains('batches')) {
          const bStore = db.createObjectStore('batches', { keyPath: 'batchId' });
          bStore.createIndex('createdAt', 'createdAt', { unique: false });
        }
        if (!db.objectStoreNames.contains('templates')) {
          db.createObjectStore('templates', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function txRun(storeName, mode, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let req;
      try {
        req = fn(store);
      } catch (err) {
        reject(err);
        return;
      }
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error || (req && req.error));
      tx.onabort = () => reject(tx.error);
    });
  }

  const StudioDB = {
    async getAllCertificates() {
      const list = await txRun('certificates', 'readonly', (s) => s.getAll());
      return (list || []).sort((a, b) => (b.issuedAt || '').localeCompare(a.issuedAt || ''));
    },
    async getCertificate(certId) {
      return txRun('certificates', 'readonly', (s) => s.get(certId));
    },
    async saveCertificate(record) {
      return txRun('certificates', 'readwrite', (s) => s.put(record));
    },
    async saveCertificatesBulk(records) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('certificates', 'readwrite');
        const store = tx.objectStore('certificates');
        for (const r of records) store.put(r);
        tx.oncomplete = () => resolve(records.length);
        tx.onerror = () => reject(tx.error);
      });
    },
    async deleteCertificate(certId) {
      return txRun('certificates', 'readwrite', (s) => s.delete(certId));
    },
    async clearCertificates() {
      return txRun('certificates', 'readwrite', (s) => s.clear());
    },

    async getAllBatches() {
      const list = await txRun('batches', 'readonly', (s) => s.getAll());
      return (list || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    },
    async saveBatch(batch) {
      return txRun('batches', 'readwrite', (s) => s.put(batch));
    },
    async clearBatches() {
      return txRun('batches', 'readwrite', (s) => s.clear());
    },

    async getAllTemplates() {
      const list = await txRun('templates', 'readonly', (s) => s.getAll());
      return (list || []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    },
    async saveTemplate(tpl) {
      return txRun('templates', 'readwrite', (s) => s.put(tpl));
    },
    async deleteTemplate(id) {
      return txRun('templates', 'readwrite', (s) => s.delete(id));
    },

    async getKV(key, fallback = null) {
      const row = await txRun('kv', 'readonly', (s) => s.get(key));
      return row ? row.value : fallback;
    },
    async setKV(key, value) {
      return txRun('kv', 'readwrite', (s) => s.put({ key, value }));
    },

    async exportAll() {
      const [certificates, batches, templates, config, settings, logo] = await Promise.all([
        this.getAllCertificates(),
        this.getAllBatches(),
        this.getAllTemplates(),
        this.getKV('designConfig', null),
        this.getKV('appSettings', null),
        this.getKV('customLogo', null)
      ]);
      return {
        app: 'Premium Certificate Issuance Studio',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        certificates,
        batches,
        templates,
        designConfig: config,
        appSettings: settings,
        customLogo: logo
      };
    },

    async importAll(payload) {
      if (!payload || typeof payload !== 'object') {
        throw new Error('Invalid backup file');
      }
      if (Array.isArray(payload.certificates)) {
        await this.saveCertificatesBulk(payload.certificates);
      }
      if (Array.isArray(payload.batches)) {
        for (const b of payload.batches) await this.saveBatch(b);
      }
      if (Array.isArray(payload.templates)) {
        for (const t of payload.templates) await this.saveTemplate(t);
      }
      if (payload.designConfig) await this.setKV('designConfig', payload.designConfig);
      if (payload.appSettings) await this.setKV('appSettings', payload.appSettings);
      if (payload.customLogo !== undefined) await this.setKV('customLogo', payload.customLogo);
    }
  };

  global.StudioDB = StudioDB;
})(window);
