// ========================================
// Sync Manager - Manejo de sincronización offline/online
// ========================================

class SyncManager {
    constructor() {
        this.isOnline = navigator.onLine;
        this.isSyncing = false;
        this.setupEventListeners();
    }

    /**
     * Configurar listeners para cambios de conexión
     */
    setupEventListeners() {
        window.addEventListener('online', () => {
            console.log('🌐 Conexión restaurada');
            this.isOnline = true;
            this.updateUI(true);
            this.syncPendingData();
        });

        window.addEventListener('offline', () => {
            console.log('📡 Sin conexión');
            this.isOnline = false;
            this.updateUI(false);
        });

        // Sync automático cada 5 minutos si está online
        setInterval(() => {
            if (this.isOnline && !this.isSyncing) {
                this.syncPendingData();
            }
        }, 5 * 60 * 1000);
    }

    /**
     * Actualizar UI según estado de conexión
     */
    updateUI(online) {
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = statusIndicator.querySelector('.status-text');
        const offlineNotice = document.querySelector('.offline-notice');

        if (online) {
            statusIndicator.classList.remove('offline');
            statusIndicator.classList.add('online');
            statusText.textContent = 'Online';
            if (offlineNotice) offlineNotice.style.display = 'none';
        } else {
            statusIndicator.classList.remove('online');
            statusIndicator.classList.add('offline');
            statusText.textContent = 'Offline';
            if (offlineNotice) offlineNotice.style.display = 'block';
        }
    }

    /**
     * Sincronizar datos pendientes con el servidor
     */
    async syncPendingData() {
        if (this.isSyncing || !this.isOnline) return;

        this.isSyncing = true;
        this.showSyncStatus(true);

        try {
            // Obtener incidentes no sincronizados
            const unsyncedIncidentes = await dbManager.getUnsyncedIncidentes();

            if (unsyncedIncidentes.length === 0) {
                console.log('✅ No hay datos pendientes de sincronización');
                this.showSyncStatus(false);
                this.isSyncing = false;
                return;
            }

            console.log(`🔄 Sincronizando ${unsyncedIncidentes.length} incidentes...`);

            // Enviar al servidor
            const response = await fetch(`${API_URL}/sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    incidentes: unsyncedIncidentes
                })
            });

            if (!response.ok) {
                throw new Error('Error en sincronización');
            }

            const result = await response.json();
            console.log('✅ Respuesta de sincronización:', result);

            // Marcar incidentes como sincronizados
            for (const exitoso of result.resultados.exitosos) {
                await dbManager.markAsSynced(exitoso.client_id, {
                    n_atencion: exitoso.n_atencion
                });
            }

            // Actualizar dashboard
            if (window.dashboardManager) {
                await window.dashboardManager.loadStats();
            }

            this.showNotification(`✅ ${result.resultados.exitosos.length} incidentes sincronizados`, 'success');

        } catch (error) {
            console.error('❌ Error en sincronización:', error);
            this.showNotification('⚠️ Error al sincronizar datos', 'error');
        } finally {
            this.showSyncStatus(false);
            this.isSyncing = false;
        }
    }

   /**
 * Descargar datos del servidor (Pull) - Subir pendientes primero
 */
async pullFromServer() {
    if (!this.isOnline) {
        console.log('📡 Modo offline - usando datos locales');
        return;
    }

    try {
        console.log('⬇️ Sincronizando con el servidor...');

        // ========== SUBIR DATOS NO SINCRONIZADOS PRIMERO ==========
        console.log('📤 Verificando incidentes pendientes de subir...');
        const unsyncedIncidentes = await dbManager.getUnsyncedIncidentes();
        
        if (unsyncedIncidentes.length > 0) {
            console.log(`📤 Subiendo ${unsyncedIncidentes.length} incidentes al servidor...`);
            
            for (const incidente of unsyncedIncidentes) {
                try {
                    const response = await fetch(`${API_URL}/incidentes`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(incidente)
                    });

                    if (response.ok) {
                        const result = await response.json();
                        console.log(`  ✅ Subido: N°${result.incidente.n_atencion}`);
                        
                        // Actualizar con n_atencion del servidor
                        incidente.id = result.incidente.id;
                        incidente.n_atencion = result.incidente.n_atencion;
                        incidente.synced = 1;
                        await dbManager.saveIncidente(incidente);
                    }
                } catch (error) {
                    console.error(`  ❌ Error al subir incidente:`, error);
                }
            }
        } else {
            console.log('✅ No hay incidentes pendientes');
        }

        // ========== DESCARGAR INCIDENTES DEL SERVIDOR ==========
        // ========== DESCARGAR INCIDENTES DEL SERVIDOR ==========
const incidentesResponse = await fetch(`${API_URL}/incidentes?per_page=99999`);
const incidentesData = await incidentesResponse.json();


        console.log(`📦 Servidor tiene ${incidentesData.total || 0} incidentes`);

        // ✅ LIMPIAR y RECARGAR desde servidor
        await dbManager.clearIncidentes();
        console.log('🗑️ Cache limpiado');

        if (incidentesData.incidentes && incidentesData.incidentes.length > 0) {
            for (const incidente of incidentesData.incidentes) {
                incidente.synced = 1;
                await dbManager.saveIncidente(incidente);
            }
            console.log(`✅ ${incidentesData.incidentes.length} incidentes sincronizados`);
        } else {
            console.log('📭 No hay incidentes en el servidor');
        }

        // ========== USUARIOS Y PERSONAL ==========
        const personalLocal = await dbManager.getPersonal();
        if (personalLocal.length === 0) {
            const personalResponse = await fetch(`${API_URL}/personal`);
            const personal = await personalResponse.json();
            await dbManager.cachePersonal(personal);
            console.log(`✅ ${personal.length} practicantes cargados`);
        } else {
            console.log(`✅ ${personalLocal.length} practicantes en cache`);
        }

        const usuariosLocal = await dbManager.getUsuarios();
        if (usuariosLocal.length === 0) {
            const usuariosResponse = await fetch(`${API_URL}/usuarios`);
            const usuarios = await usuariosResponse.json();
            await dbManager.cacheUsuarios(usuarios);
            console.log(`✅ ${usuarios.length} usuarios cargados`);
        } else {
            console.log(`✅ ${usuariosLocal.length} usuarios en cache`);
        }

        console.log('✅ Sincronización completa');

    } catch (error) {
        console.error('❌ Error al sincronizar:', error);
        console.log('⚠️ Usando datos locales');
        throw error;
    }
}




    /**
     * Mostrar indicador de sincronización
     */
    showSyncStatus(show) {
        const syncStatus = document.getElementById('syncStatus');
        if (syncStatus) {
            syncStatus.style.display = show ? 'flex' : 'none';
        }
    }

    /**
     * Mostrar notificación temporal
     */
    showNotification(message, type = 'info') {
        // Crear elemento de notificación
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 9999;
            animation: slideIn 0.3s ease;
        `;

        document.body.appendChild(notification);

        // Remover después de 3 segundos
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    /**
 * Guardar incidente (online o offline)
 */
    async saveIncidente(incidenteData) {
        // Asegurar que tenga un ID
        if (!incidenteData.id) {
            incidenteData.id = dbManager.generateUUID();
        }

        // Asegurar client_id
        if (!incidenteData.client_id) {
            incidenteData.client_id = dbManager.generateUUID();
        }

        console.log('💾 Guardando incidente:', incidenteData);

        if (this.isOnline) {
            try {
                // Intentar enviar al servidor PRIMERO
                const response = await fetch(`${API_URL}/incidentes`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(incidenteData)
                });

                if (response.ok) {
                    const result = await response.json();
                    console.log('✅ Respuesta del servidor:', result);

                    // Guardar en IndexedDB con datos del servidor
                    const incidenteConDatosServidor = result.incidente;
                    incidenteConDatosServidor.synced = 1; // ← Cambiar a 1

                    await dbManager.saveIncidente(incidenteConDatosServidor);

                    this.showNotification('✅ Incidente guardado y sincronizado', 'success');
                    return incidenteConDatosServidor;
                } else {
                    throw new Error('Error en la respuesta del servidor');
                }
            } catch (error) {
                console.error('❌ Error al enviar al servidor:', error);
                // Si falla, guardar localmente
                incidenteData.synced = 0; // ← Cambiar a 0
                await dbManager.saveIncidente(incidenteData);
                this.showNotification('💾 Incidente guardado localmente (se sincronizará después)', 'info');
                return incidenteData;
            }
        } else {
            // Sin conexión, guardar localmente
            incidenteData.synced = 0; // ← Cambiar a 0
            await dbManager.saveIncidente(incidenteData);
            this.showNotification('💾 Incidente guardado offline (se sincronizará después)', 'info');
            return incidenteData;
        }
    }

}

// Instancia global
const syncManager = new SyncManager();
