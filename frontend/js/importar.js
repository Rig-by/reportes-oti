// ========================================
// Importar Manager - Importación de CSV
// ========================================

class ImportarManager {
    constructor() {
        this.csvData = [];
        this.fileInput = null;
        this.setupEventListeners();
    }

    /**
     * Configurar event listeners
     */
    setupEventListeners() {
        const fileInput = document.getElementById('csvFileInput');
        const btnImportar = document.getElementById('btnImportarCSV');

        if (fileInput) {
            this.fileInput = fileInput;
            fileInput.addEventListener('change', (e) => {
                this.handleFileSelect(e);
            });
        }

        if (btnImportar) {
            btnImportar.addEventListener('click', () => {
                this.importarDatos();
            });
        }
    }

    /**
 * Importar incidentes desde CSV
 */
async importarIncidentes(incidentes) {
    let importados = 0;
    let errores = 0;

    this.updateProgress(0, incidentes.length);

    for (let i = 0; i < incidentes.length; i++) {
        try {
            const incidente = incidentes[i];
            
            // ✅ Guardar con synced = 0 (no sincronizado)
            incidente.synced = 0;
            
            await dbManager.saveIncidente(incidente);
            console.log(`✅ ${i + 1}/${incidentes.length}: ${incidente.nombre_usuario}`);
            
            importados++;
            this.updateProgress(i + 1, incidentes.length);

        } catch (error) {
            console.error(`❌ Error al importar incidente ${i + 1}:`, error);
            errores++;
        }
    }

    return { importados, errores };
}



    /**
     * Manejar selección de archivo
     */
    async handleFileSelect(event) {
        const file = event.target.files[0];

        if (!file) return;

        if (!file.name.endsWith('.csv')) {
            this.showStatus('⚠️ Por favor selecciona un archivo CSV', 'error');
            return;
        }

        try {
            const text = await this.readFile(file);
            this.csvData = this.parseCSV(text);

            if (this.csvData.length === 0) {
                this.showStatus('⚠️ El archivo CSV está vacío', 'error');
                return;
            }

            // Mostrar vista previa
            this.showPreview();

            // Habilitar botón de importar
            document.getElementById('btnImportarCSV').disabled = false;

            this.showStatus(`✅ Archivo cargado: ${this.csvData.length} registros encontrados`, 'success');

        } catch (error) {
            console.error('Error al leer archivo:', error);
            this.showStatus('❌ Error al leer el archivo', 'error');
        }
    }

    /**
     * Leer archivo como texto
     */
    readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsText(file, 'UTF-8');
        });
    }

    /**
     * Parsear CSV a array de objetos
     */
    parseCSV(text) {
        const lines = text.split('\n').filter(line => line.trim());

        if (lines.length < 2) return [];

        // Primera línea son los headers
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"/, '').replace(/"$/, ''));

        const data = [];

        // Procesar cada línea (saltando el header)
        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i]);

            if (values.length === 0) continue;

            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index] || '';
            });

            data.push(row);
        }

        return data;
    }

    /**
     * Parsear una línea de CSV manejando comillas
     */
    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }

        result.push(current.trim());
        return result;
    }

    /**
     * Mostrar vista previa de los datos
     */
    showPreview() {
        const preview = document.getElementById('csvPreview');
        const previewTable = document.getElementById('previewTable');

        if (!preview || !previewTable) return;

        // Mostrar solo las primeras 5 filas
        const previewData = this.csvData.slice(0, 5);

        const headers = Object.keys(previewData[0]);

        let html = `
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            ${headers.map(h => `<th>${h}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${previewData.map(row => `
                            <tr>
                                ${headers.map(h => `<td>${this.escapeHtml(row[h])}</td>`).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        previewTable.innerHTML = html;
        preview.style.display = 'block';
    }

    /**
     * Importar datos a la base de datos
     */
    async importarDatos() {
        if (this.csvData.length === 0) {
            alert('⚠️ No hay datos para importar');
            return;
        }

        const confirmacion = confirm(
            `¿Estás seguro de importar ${this.csvData.length} registros?\n\n` +
            'Esto puede tomar unos momentos.'
        );

        if (!confirmacion) return;

        try {
            this.showStatus('⏳ Importando datos...', 'info');

            const btn = document.getElementById('btnImportarCSV');
            btn.disabled = true;
            btn.innerHTML = '<span class="loading"></span> Importando...';

            let exitosos = 0;
            let errores = 0;

            for (const row of this.csvData) {
                try {
                    const incidente = this.mapearCSVaIncidente(row);
                    await dbManager.saveIncidente(incidente);
                    exitosos++;
                } catch (error) {
                    console.error('Error al importar fila:', error, row);
                    errores++;
                }

                // Actualizar progreso cada 10 registros
                if ((exitosos + errores) % 10 === 0) {
                    this.showStatus(
                        `⏳ Importando... ${exitosos + errores}/${this.csvData.length}`,
                        'info'
                    );
                }
            }

            // Sincronizar con el servidor si está online
            if (navigator.onLine && window.syncManager) {
                await syncManager.syncPendingData();
            }

            // Actualizar estadísticas
            if (window.dashboardManager) {
                await dashboardManager.loadStats();
                await dashboardManager.loadRecentIncidents();
            }

            this.showStatus(
                `✅ Importación completada: ${exitosos} exitosos, ${errores} errores`,
                exitosos > 0 ? 'success' : 'error'
            );

            // Resetear formulario
            btn.disabled = false;
            btn.innerHTML = '📤 Importar Datos';
            this.fileInput.value = '';
            this.csvData = [];
            document.getElementById('csvPreview').style.display = 'none';

        } catch (error) {
            console.error('Error durante la importación:', error);
            this.showStatus('❌ Error durante la importación', 'error');
            document.getElementById('btnImportarCSV').disabled = false;
            document.getElementById('btnImportarCSV').innerHTML = '📤 Importar Datos';
        }
    }

    /**
     * Mapear fila CSV a objeto Incidente
     */
    mapearCSVaIncidente(row) {
        return {
            id: dbManager.generateUUID(),
            fecha_incidente: this.parsearFecha(row['Fecha del Incidente']),
            hora: this.parsearHora(row['Hora']),
            codigo_trabajador: row['Codigo del Trabajador'] || '',
            dni: row['DNI'] || '',
            nombre_usuario: row['Nombre de Usuario'] || '',
            oficina: row['Oficina'] || '',
            sede: row['Cede'] || row['Sede'] || 'C.U.',
            tipo_incidente: row['Tipo de Incidente'] || 'Otro',
            descripcion_incidente: row['Descripcion del Incidente'] || '',
            personal_asignado_nombres: row['Personal Asignado'] || '',
            prioridad: this.normalizarPrioridad(row['Prioridad']),
            detalle_solucion: row['Detalles de Solucion'] || '',
            observaciones: row['Observacion y Comentarios'] || '',
            celular_encargado: row['Celular de Encargado'] || '',
            // estado: NO SE INCLUYE MÁS
            synced: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
    }


    /**
     * Parsear fecha del CSV (formato dd/mm/yyyy)
     */
    parsearFecha(fechaStr) {
        if (!fechaStr) return new Date().toISOString().split('T')[0];

        // Intentar varios formatos
        // Formato: dd/mm/yyyy
        const partes = fechaStr.split('/');
        if (partes.length === 3) {
            const [dia, mes, año] = partes;
            return `${año}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
        }

        // Formato: yyyy-mm-dd (ya correcto)
        if (fechaStr.includes('-')) {
            return fechaStr;
        }

        return new Date().toISOString().split('T')[0];
    }

    /**
     * Parsear hora del CSV
     */
    parsearHora(horaStr) {
        if (!horaStr) return '00:00';

        // Ya está en formato HH:MM
        if (horaStr.includes(':')) {
            const partes = horaStr.split(':');
            return `${partes[0].padStart(2, '0')}:${partes[1].padStart(2, '0')}`;
        }

        return '00:00';
    }

    /**
     * Normalizar prioridad
     */
    normalizarPrioridad(prioridad) {
        if (!prioridad) return 'Media';

        const p = prioridad.toLowerCase();
        if (p.includes('alta') || p.includes('high')) return 'Alta';
        if (p.includes('baja') || p.includes('low')) return 'Baja';
        return 'Media';
    }

    /**
     * Mostrar estado de la importación
     */
    showStatus(mensaje, tipo = 'info') {
        const statusDiv = document.getElementById('importStatus');
        if (!statusDiv) return;

        const colores = {
            success: '#4caf50',
            error: '#f44336',
            info: '#2196f3',
            warning: '#ff9800'
        };

        statusDiv.style.cssText = `
            margin-top: 20px;
            padding: 15px;
            border-radius: 8px;
            background: ${colores[tipo]};
            color: white;
            font-weight: 600;
        `;

        statusDiv.textContent = mensaje;
    }

    /**
     * Escapar HTML
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Instancia global
window.importarManager = null;
