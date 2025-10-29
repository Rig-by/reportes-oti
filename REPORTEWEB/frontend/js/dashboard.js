// ========================================
// Dashboard Manager - Estadísticas y gráficos
// ========================================

class DashboardManager {
    constructor() {
        this.chart = null;
    }

    /**
 * Cargar estadísticas del dashboard
 */
async loadStats() {
    try {
        const incidentes = await dbManager.getAllIncidentes();

        const stats = {
            total: incidentes.length,
            alta: incidentes.filter(i => i.prioridad === 'Alta').length,
            media: incidentes.filter(i => i.prioridad === 'Media').length,
            baja: incidentes.filter(i => i.prioridad === 'Baja').length
        };

        this.updateStatsUI(stats);
        this.updateChart(stats);

    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
    }
}

/**
 * Actualizar UI de estadísticas
 */
updateStatsUI(stats) {
    document.getElementById('stat-total').textContent = stats.total;
    document.getElementById('stat-alta').textContent = stats.alta;
    document.getElementById('stat-media').textContent = stats.media;
    document.getElementById('stat-baja').textContent = stats.baja;
}

/**
 * Renderizar tarjeta de incidente
 */
renderIncidentCard(incidente) {
    const practicantes = incidente.personal_asignado_nombres || 'Sin asignar';

    return `
        <div class="incident-card" data-id="${incidente.id}">
            <div class="incident-header">
                <div class="incident-main-info">
                    <div class="incident-title">
                        📍 ${incidente.oficina || 'Sin oficina especificada'}
                    </div>
                    <div class="incident-meta">
                        📅 ${this.formatDate(incidente.fecha_incidente)} ${incidente.hora || ''} • 
                        👤 ${incidente.nombre_usuario || 'Sin especificar'}
                    </div>
                    <div class="incident-personal-asignado">
                        👥 ${practicantes}
                    </div>
                </div>
                <div class="incident-actions">
                    <button class="btn-edit" data-id="${incidente.id}" title="Editar">✏️</button>
                    <button class="btn-delete" data-id="${incidente.id}" title="Eliminar">🗑️</button>
                </div>
            </div>
            
            <div class="incident-details">
                <div class="detail-item">
                    <span class="detail-icon">🏢</span>
                    <span class="detail-label">Sede:</span>
                    <span class="detail-value">${incidente.sede || 'No especificada'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-icon">🔧</span>
                    <span class="detail-label">Tipo:</span>
                    <span class="detail-value">${incidente.tipo_incidente || 'No especificado'}</span>
                </div>
            </div>
            
            <div class="incident-description">
                ${(incidente.descripcion_incidente || '').substring(0, 150)}${(incidente.descripcion_incidente || '').length > 150 ? '...' : ''}
            </div>
        </div>
    `;
}





    /**
     * Actualizar gráfico de prioridades
     */
    updateChart(stats) {
        const canvas = document.getElementById('priorityChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        // Destruir gráfico anterior si existe
        if (this.chart) {
            this.chart.destroy();
        }

        // Crear nuevo gráfico (Chart.js simple sin librería)
        this.drawBarChart(ctx, canvas.width, canvas.height, {
            labels: ['Alta', 'Media', 'Baja'],
            data: [stats.alta, stats.media, stats.baja],
            colors: ['#f44336', '#ff9800', '#4caf50']
        });
    }

    /**
     * Dibujar gráfico de barras simple (sin Chart.js)
     */
    drawBarChart(ctx, width, height, data) {
        const padding = 40;
        const barWidth = (width - padding * 2) / data.labels.length / 1.5;
        const maxValue = Math.max(...data.data, 1);
        const chartHeight = height - padding * 2;

        // Limpiar canvas
        ctx.clearRect(0, 0, width, height);

        // Dibujar ejes
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, height - padding);
        ctx.lineTo(width - padding, height - padding);
        ctx.stroke();

        // Dibujar barras
        data.labels.forEach((label, index) => {
            const value = data.data[index];
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + (index * (barWidth * 2));
            const y = height - padding - barHeight;

            // Barra
            ctx.fillStyle = data.colors[index];
            ctx.fillRect(x, y, barWidth, barHeight);

            // Valor encima de la barra
            ctx.fillStyle = '#424242';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(value, x + barWidth / 2, y - 10);

            // Etiqueta debajo
            ctx.fillStyle = '#757575';
            ctx.font = '12px Arial';
            ctx.fillText(label, x + barWidth / 2, height - padding + 20);
        });
    }

    /**
     * Cargar últimos incidentes
     */
    async loadRecentIncidents() {
        try {
            const incidentes = await dbManager.getAllIncidentes();
            
            // Ordenar por fecha más reciente
            incidentes.sort((a, b) => {
                return new Date(b.created_at) - new Date(a.created_at);
            });

            // Tomar los últimos 5
            const recent = incidentes.slice(0, 5);

            // Renderizar
            const container = document.getElementById('recentList');
            if (!container) return;

            if (recent.length === 0) {
                container.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">No hay incidentes registrados</p>';
                return;
            }

            container.innerHTML = recent.map(inc => this.renderIncidentCard(inc)).join('');

        } catch (error) {
            console.error('Error al cargar incidentes recientes:', error);
        }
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
window.dashboardManager = null;
