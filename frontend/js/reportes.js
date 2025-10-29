// ========================================
// Reportes Manager - Generación de reportes avanzados
// ========================================

class ReportesManager {
    constructor() {
        this.filteredData = [];
        this.setupEventListeners();
    }

    /**
     * Configurar event listeners
     */
    setupEventListeners() {
        const btnGenerar = document.getElementById('btnGenerarReporte');
        const btnExportar = document.getElementById('btnExportarExcel');
        const btnLimpiar = document.getElementById('btnLimpiarFiltros');

        if (btnGenerar) {
            btnGenerar.addEventListener('click', () => this.generarReporte());
        }

        if (btnExportar) {
            btnExportar.addEventListener('click', () => this.exportarExcel());
        }

        if (btnLimpiar) {
            btnLimpiar.addEventListener('click', () => this.limpiarFiltros());
        }
    }

    /**
     * Cargar datos para filtros
     */
    async cargarFiltros() {
        try {
            // Cargar personal técnico en el select
            const personal = await dbManager.getPersonal();
            const selectPersonal = document.getElementById('reportPersonal');

            if (selectPersonal) {
                selectPersonal.innerHTML = '<option value="">Todos</option>';
                personal.forEach(p => {
                    const option = document.createElement('option');
                    option.value = p.nombre;
                    option.textContent = p.nombre;
                    selectPersonal.appendChild(option);
                });
            }

            // Establecer fechas por defecto (último mes)
            const hoy = new Date();
            const haceUnMes = new Date();
            haceUnMes.setMonth(haceUnMes.getMonth() - 1);

            const fechaInicio = document.getElementById('reportFechaInicio');
            const fechaFin = document.getElementById('reportFechaFin');

            if (fechaInicio) fechaInicio.value = haceUnMes.toISOString().split('T')[0];
            if (fechaFin) fechaFin.value = hoy.toISOString().split('T')[0];

        } catch (error) {
            console.error('Error al cargar filtros:', error);
        }
    }

    /**
     * Obtener valores de filtros
     */
    obtenerFiltros() {
        return {
            fechaInicio: document.getElementById('reportFechaInicio')?.value || '',
            fechaFin: document.getElementById('reportFechaFin')?.value || '',
            personal: document.getElementById('reportPersonal')?.value || '',
            sede: document.getElementById('reportSede')?.value || '',
            tipo: document.getElementById('reportTipo')?.value || '',
            prioridad: document.getElementById('reportPrioridad')?.value || ''
        };
    }

    /**
     * Aplicar filtros a los incidentes
     */
    aplicarFiltros(incidentes, filtros) {
        return incidentes.filter(inc => {
            // Filtro por fecha
            if (filtros.fechaInicio) {
                const fechaInc = new Date(inc.fecha_incidente);
                const fechaMin = new Date(filtros.fechaInicio);
                if (fechaInc < fechaMin) return false;
            }

            if (filtros.fechaFin) {
                const fechaInc = new Date(inc.fecha_incidente);
                const fechaMax = new Date(filtros.fechaFin);
                fechaMax.setHours(23, 59, 59);
                if (fechaInc > fechaMax) return false;
            }

            // Filtro por personal (buscar en la cadena de nombres)
            if (filtros.personal) {
                const personal = inc.personal_asignado_nombres || '';
                if (!personal.toLowerCase().includes(filtros.personal.toLowerCase())) {
                    return false;
                }
            }

            // Filtro por sede
            if (filtros.sede && inc.sede !== filtros.sede) {
                return false;
            }

            // Filtro por tipo
            if (filtros.tipo && inc.tipo_incidente !== filtros.tipo) {
                return false;
            }

            // Filtro por prioridad
            if (filtros.prioridad && inc.prioridad !== filtros.prioridad) {
                return false;
            }

            return true;
        });
    }

    /**
     * Generar reporte con filtros
     */
    async generarReporte() {
        try {
            // Obtener todos los incidentes
            const todosIncidentes = await dbManager.getAllIncidentes();

            // Aplicar filtros
            const filtros = this.obtenerFiltros();
            this.filteredData = this.aplicarFiltros(todosIncidentes, filtros);

            // Mostrar resultados
            this.mostrarResultados();

        } catch (error) {
            console.error('Error al generar reporte:', error);
            alert('Error al generar el reporte');
        }
    }

    /**
     * Mostrar resultados del reporte
     */
    mostrarResultados() {
        const container = document.getElementById('reportResultados');
        if (!container) return;

        if (this.filteredData.length === 0) {
            container.innerHTML = `
                <p style="text-align:center;color:#999;padding:40px;">
                    No se encontraron incidentes con los filtros seleccionados
                </p>
            `;
            return;
        }

        // Calcular estadísticas
        const stats = this.calcularEstadisticas();

        // Renderizar
        container.innerHTML = `
            <div class="report-summary">
                <h3>Resumen del Reporte</h3>
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon">📊</div>
                        <div class="stat-info">
                            <span class="stat-label">Total Encontrados</span>
                            <span class="stat-value">${this.filteredData.length}</span>
                        </div>
                    </div>
                    
                    

                    <div class="stat-card">
                        <div class="stat-icon">👥</div>
                        <div class="stat-info">
                            <span class="stat-label">Personal Involucrado</span>
                            <span class="stat-value">${stats.personalUnico}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="report-charts">
                <h3>Distribución por Personal Técnico</h3>
                <div class="personal-stats">
                    ${this.renderPersonalStats(stats.porPersonal)}
                </div>
            </div>

            <div class="report-table">
                <h3>Detalle de Incidentes</h3>
                <div style="overflow-x:auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>N° Atención</th>
                                <th>Fecha</th>
                                <th>Usuario</th>
                                <th>Sede</th>
                                <th>Tipo</th>
                                <th>Prioridad</th>
                                <th>Personal Asignado</th>
                              
                            </tr>
                        </thead>
                        <tbody>
                            ${this.renderTableRows()}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    calcularEstadisticas() {
    const stats = {
        total: this.filteredData.length,
        porPersonal: {},
        personalUnico: 0
    };

    const personalSet = new Set();

    this.filteredData.forEach(inc => {
        // Contar por personal
        if (inc.personal_asignado_nombres) {
            const nombres = inc.personal_asignado_nombres.split(',').map(n => n.trim());
            nombres.forEach(nombre => {
                if (nombre) {
                    personalSet.add(nombre);
                    stats.porPersonal[nombre] = (stats.porPersonal[nombre] || 0) + 1;
                }
            });
        }
    });

    stats.personalUnico = personalSet.size;
    return stats;
}


    /**
     * Renderizar estadísticas por personal
     */
    renderPersonalStats(porPersonal) {
        const entries = Object.entries(porPersonal)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10); // Top 10

        if (entries.length === 0) {
            return '<p style="text-align:center;color:#999;">Sin datos de personal</p>';
        }

        return entries.map(([nombre, cantidad]) => {
            const porcentaje = (cantidad / this.filteredData.length * 100).toFixed(1);
            return `
                <div class="personal-stat-item">
                    <div class="personal-name">${nombre}</div>
                    <div class="personal-bar-container">
                        <div class="personal-bar" style="width: ${porcentaje}%"></div>
                        <span class="personal-count">${cantidad} incidentes (${porcentaje}%)</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Renderizar filas de la tabla
     */
    renderTableRows() {
        return this.filteredData
            .sort((a, b) => (b.n_atencion || 0) - (a.n_atencion || 0))
            .map(inc => `
                <tr>
                    <td>${inc.n_atencion || 'Pendiente'}</td>
                    <td>${this.formatDate(inc.fecha_incidente)}</td>
                    <td>${inc.nombre_usuario || '-'}</td>
                    <td>${inc.sede || '-'}</td>
                    <td>${inc.tipo_incidente || '-'}</td>
                    <td><span class="badge ${(inc.prioridad || 'media').toLowerCase()}">${inc.prioridad || 'Media'}</span></td>
                    <td>${inc.personal_asignado_nombres || 'Sin asignar'}</td>
                    <td><span class="badge ${(inc.estado || 'pendiente').toLowerCase().replace(' ', '')}">${inc.estado || 'Pendiente'}</span></td>
                </tr>
            `).join('');
    }

    /**
     * Exportar a Excel (CSV)
     */
    exportarExcel() {
        if (this.filteredData.length === 0) {
            alert('⚠️ No hay datos para exportar. Genera primero un reporte.');
            return;
        }

        // Crear CSV
        const headers = [
            'N° Atención', 'Fecha', 'Hora', 'Código', 'DNI', 'Usuario',
            'Oficina', 'Sede', 'Tipo', 'Descripción', 'Personal Asignado',
            'Prioridad', 'Estado', 'Solución', 'Observaciones', 'Celular'
        ];

        const rows = this.filteredData.map(inc => [
            inc.n_atencion || '',
            inc.fecha_incidente || '',
            inc.hora || '',
            inc.codigo_trabajador || '',
            inc.dni || '',
            inc.nombre_usuario || '',
            inc.oficina || '',
            inc.sede || '',
            inc.tipo_incidente || '',
            `"${(inc.descripcion_incidente || '').replace(/"/g, '""')}"`,
            `"${(inc.personal_asignado_nombres || '').replace(/"/g, '""')}"`,
            inc.prioridad || '',
            inc.estado || '',
            `"${(inc.detalle_solucion || '').replace(/"/g, '""')}"`,
            `"${(inc.observaciones || '').replace(/"/g, '""')}"`,
            inc.celular_encargado || ''
        ]);

        const csv = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');

        // Descargar archivo
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        const fecha = new Date().toISOString().split('T')[0];
        link.setAttribute('href', url);
        link.setAttribute('download', `reporte_incidencias_${fecha}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        console.log('✅ Reporte exportado a CSV');
    }

    /**
     * Limpiar filtros
     */
    limpiarFiltros() {
        document.getElementById('reportFechaInicio').value = '';
        document.getElementById('reportFechaFin').value = '';
        document.getElementById('reportPersonal').value = '';
        document.getElementById('reportSede').value = '';
        document.getElementById('reportTipo').value = '';
        document.getElementById('reportPrioridad').value = '';

        document.getElementById('reportResultados').innerHTML = '';
        this.filteredData = [];
    }

    /**
     * Formatear fecha
     */
    formatDate(dateString) {
        if (!dateString) return 'Sin fecha';
        const date = new Date(dateString);
        return date.toLocaleDateString('es-PE', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }
}

// Instancia global
window.reportesManager = null;
