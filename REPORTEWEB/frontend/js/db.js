// ========================================
// IndexedDB Manager - Base de datos local del navegador
// ========================================

const DB_NAME = 'IncidenciasDB';
const DB_VERSION = 1;
const API_URL = 'http://localhost:5000/api';

class DatabaseManager {
    constructor() {
        this.db = null;
    }

    /**
     * Inicializar la base de datos IndexedDB
     */
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                console.log('✅ IndexedDB inicializado');
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Store para incidentes
                if (!db.objectStoreNames.contains('incidentes')) {
                    const incidentesStore = db.createObjectStore('incidentes', { keyPath: 'id' });
                    incidentesStore.createIndex('n_atencion', 'n_atencion', { unique: false });
                    incidentesStore.createIndex('estado', 'estado', { unique: false });
                    incidentesStore.createIndex('prioridad', 'prioridad', { unique: false });
                    incidentesStore.createIndex('synced', 'synced', { unique: false });
                    incidentesStore.createIndex('fecha_incidente', 'fecha_incidente', { unique: false });
                }

                // Store para usuarios (cache)
                if (!db.objectStoreNames.contains('usuarios')) {
                    const usuariosStore = db.createObjectStore('usuarios', { keyPath: 'codigo' });
                    usuariosStore.createIndex('nombre', 'nombre', { unique: false });
                }

                // Store para personal técnico (cache)
                if (!db.objectStoreNames.contains('personal')) {
                    const personalStore = db.createObjectStore('personal', { keyPath: 'id' });
                    personalStore.createIndex('nombre', 'nombre', { unique: false });
                }

                // Store para cola de sincronización
                if (!db.objectStoreNames.contains('syncQueue')) {
                    const syncStore = db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
                    syncStore.createIndex('synced', 'synced', { unique: false });
                    syncStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                console.log('✅ Estructura de IndexedDB creada');
            };
        });
    }

    /**
 * Guardar un incidente en IndexedDB
 */
    async saveIncidente(incidente) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['incidentes'], 'readwrite');
            const store = transaction.objectStore('incidentes');

            // Asegurar que tenga un ID
            if (!incidente.id) {
                incidente.id = this.generateUUID();
            }

            // Convertir synced a número (0 = false, 1 = true)
            if (incidente.synced === undefined || incidente.synced === null) {
                incidente.synced = 0; // No sincronizado
            } else if (typeof incidente.synced === 'boolean') {
                incidente.synced = incidente.synced ? 1 : 0;
            }

            // Client ID para tracking
            if (!incidente.client_id) {
                incidente.client_id = this.generateUUID();
            }

            const request = store.put(incidente);

            request.onsuccess = () => {
                console.log('✅ Incidente guardado en IndexedDB:', incidente.id);
                resolve(incidente);
            };

            request.onerror = () => reject(request.error);
        });
    }


    /**
     * Obtener todos los incidentes de IndexedDB
     */
    async getAllIncidentes() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['incidentes'], 'readonly');
            const store = transaction.objectStore('incidentes');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Obtener un incidente por ID
     */
    async getIncidente(id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['incidentes'], 'readonly');
            const store = transaction.objectStore('incidentes');
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    /**
 * Obtener incidentes no sincronizados
 */
    async getUnsyncedIncidentes() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['incidentes'], 'readonly');
            const store = transaction.objectStore('incidentes');
            const index = store.index('synced');

            // Usar 0 en lugar de false (IndexedDB funciona mejor con números)
            const request = index.getAll(0);

            request.onsuccess = () => {
                // Filtrar también por synced === false en JavaScript
                const results = request.result.filter(inc => inc.synced === false || inc.synced === 0);
                resolve(results);
            };

            request.onerror = () => reject(request.error);
        });
    }


    /**
 * Marcar incidente como sincronizado
 */
    async markAsSynced(id, serverData = {}) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['incidentes'], 'readwrite');
            const store = transaction.objectStore('incidentes');
            const getRequest = store.get(id);

            getRequest.onsuccess = () => {
                const incidente = getRequest.result;
                if (incidente) {
                    incidente.synced = 1; // Usar 1 en lugar de true

                    // Actualizar con datos del servidor si existen
                    if (serverData.n_atencion) {
                        incidente.n_atencion = serverData.n_atencion;
                    }

                    const putRequest = store.put(incidente);
                    putRequest.onsuccess = () => resolve(incidente);
                    putRequest.onerror = () => reject(putRequest.error);
                } else {
                    reject(new Error('Incidente no encontrado'));
                }
            };

            getRequest.onerror = () => reject(getRequest.error);
        });
    }

    /**
     * Cache de usuarios
     */
    async cacheUsuarios(usuarios) {
        const transaction = this.db.transaction(['usuarios'], 'readwrite');
        const store = transaction.objectStore('usuarios');

        usuarios.forEach(usuario => {
            store.put(usuario);
        });

        return new Promise((resolve) => {
            transaction.oncomplete = () => resolve();
        });
    }

    /**
 * Obtener usuarios (para verificar si existen)
 */
async getUsuarios() {
    return new Promise((resolve, reject) => {
        if (!this.db) {
            reject(new Error('Base de datos no inicializada'));
            return;
        }

        const transaction = this.db.transaction(['usuarios'], 'readonly');
        const store = transaction.objectStore('usuarios');
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
    });
}


    /**
     * Cache de personal técnico
     */
    async cachePersonal(personal) {
        const transaction = this.db.transaction(['personal'], 'readwrite');
        const store = transaction.objectStore('personal');

        personal.forEach(p => {
            store.put(p);
        });

        return new Promise((resolve) => {
            transaction.oncomplete = () => resolve();
        });
    }

    async getPersonal() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['personal'], 'readonly');
            const store = transaction.objectStore('personal');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }



    /**
 * Eliminar incidente de IndexedDB
 */
    async deleteIncidente(id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['incidentes'], 'readwrite');
            const store = transaction.objectStore('incidentes');

            const request = store.delete(id);

            request.onsuccess = () => {
                console.log('✅ Incidente eliminado de IndexedDB:', id);
                resolve();
            };

            request.onerror = () => reject(request.error);
        });
    }


    /**
     * Limpiar toda la base de datos (útil para testing)
     */
    async clearAll() {
        const stores = ['incidentes', 'usuarios', 'personal', 'syncQueue'];

        for (const storeName of stores) {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            await store.clear();
        }

        console.log('🗑️ IndexedDB limpiado');
    }

    /**
     * Generar UUID v4
     */
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
 * Eliminar TODOS los incidentes de IndexedDB
 */
async clearIncidentes() {
    return new Promise((resolve, reject) => {
        if (!this.db) {
            console.error('❌ Base de datos no inicializada');
            reject(new Error('Base de datos no inicializada'));
            return;
        }

        const transaction = this.db.transaction(['incidentes'], 'readwrite');
        const store = transaction.objectStore('incidentes');
        
        const request = store.clear();

        request.onsuccess = () => {
            console.log('🗑️ IndexedDB limpiada');
            resolve();
        };

        request.onerror = () => {
            console.error('❌ Error al limpiar IndexedDB:', request.error);
            reject(request.error);
        };
    });
}

}

// Instancia global
const dbManager = new DatabaseManager();
