// ========================================
// App Manager - Inicialización y navegación principal
// ========================================


const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:5000/api' 
    : '/api';

class AppManager {
    constructor() {
        this.currentView = 'dashboard';
        this.modal = document.getElementById('detailModal');
    }

    /**
     * Inicializar managers
     */
    initializeManagers() {
        // Dashboard
        window.dashboardManager = new DashboardManager();

        // Forms
        window.formsManager = new FormsManager();

        // Reportes
        window.reportesManager = new ReportesManager();

        // Importar
        window.importarManager = new ImportarManager();

        console.log('✅ Managers inicializados');
    }

    async init() {
        try {
            console.log('🚀 Inicializando aplicación...');

            // Inicializar base de datos local
            await dbManager.init();

            // Inicializar managers
            this.initializeManagers();

            // Sincronizar con el servidor
            await this.loadInitialData();

            // Configurar navegación
            this.setupNavigation();

            // Configurar modal
            this.setupModal();

            // Cargar vista inicial
            this.showView('dashboard');

            console.log('✅ Aplicación inicializada correctamente');

        } catch (error) {
            console.error('❌ Error al inicializar aplicación:', error);
        }
    }

    async loadInitialData() {
        try {
            console.log('📥 Cargando datos del servidor...');
            await syncManager.pullFromServer();
        } catch (error) {
            console.error('⚠️ No se pudo conectar al servidor:', error);
            console.log('📱 Trabajando en modo offline');
        }
    }




    setupNavigation() {
        const navButtons = document.querySelectorAll('.nav-btn');
        navButtons.forEach(btn => {
            btn.addEventListener('click', async () => {
                const viewName = btn.dataset.view;
                await this.showView(viewName);
                navButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    async showView(viewName) {
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });

        const view = document.getElementById(`${viewName}-view`);
        if (view) {
            view.classList.add('active');
            this.currentView = viewName;

            // Cargar datos de la vista
            await this.loadViewData(viewName);

            // Si es el formulario de nuevo incidente, cargar personal
            if (viewName === 'nuevo' && window.formsManager && formsManager.form) {
                console.log('🔄 Cargando personal para el formulario...');
                const personal = await dbManager.getPersonal();
                formsManager.populatePersonalCheckboxes(personal);
                formsManager.setDefaultValues();
            }
        }
    }



    async loadViewData(viewName) {
    try {
        switch (viewName) {
            case 'dashboard':
                if (window.dashboardManager) {
                    await window.dashboardManager.loadStats();
                    await window.dashboardManager.loadRecentIncidents();
                } else {
                    console.error('❌ dashboardManager no está disponible');
                }
                break;
            case 'incidentes':
                await this.loadIncidentes();
                break;
            case 'reportes':
                if (window.reportesManager) {
                    await window.reportesManager.cargarFiltros();
                }
                break;
        }
    } catch (error) {
        console.error('Error al cargar datos de la vista:', error);
    }
}



    async loadIncidentes() {
        try {
            const incidentes = await dbManager.getAllIncidentes();
            incidentes.sort((a, b) => (b.n_atencion || 0) - (a.n_atencion || 0));

            const container = document.getElementById('incidentesList');
            if (!container) return;

            if (incidentes.length === 0) {
                container.innerHTML = '<p style="text-align:center;color:#999;padding:40px;">No hay incidentes registrados</p>';
                return;
            }

            if (!window.dashboardManager) {
                console.error('❌ dashboardManager no disponible para renderizar');
                return;
            }

            container.innerHTML = incidentes.map(inc =>
                window.dashboardManager.renderIncidentCard(inc)
            ).join('');

            // Event listeners
            container.querySelectorAll('.incident-card').forEach(card => {
                // Click en la tarjeta (ver detalle)
                card.addEventListener('click', (e) => {
                    // No abrir si se hizo click en botones
                    if (!e.target.closest('.btn-edit') && !e.target.closest('.btn-delete')) {
                        this.showIncidentDetail(card.dataset.id);
                    }
                });

                // Click en botón de editar
                const btnEdit = card.querySelector('.btn-edit');
                if (btnEdit) {
                    btnEdit.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.showEditModal(card.dataset.id);
                    });
                }

                // Click en botón de eliminar
                const btnDelete = card.querySelector('.btn-delete');
                if (btnDelete) {
                    btnDelete.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.eliminarIncidente(card.dataset.id);
                    });
                }
            });

            this.setupFilters(incidentes);

        } catch (error) {
            console.error('Error al cargar incidentes:', error);
        }
    }




    setupFilters(incidentes) {
        const searchInput = document.getElementById('searchInput');
        const filterPrioridad = document.getElementById('filterPrioridad');

        if (!searchInput || !filterPrioridad) return;

        const applyFilters = () => {
            const search = searchInput.value.toLowerCase();
            const prioridad = filterPrioridad.value;

            let filtered = incidentes;

            // Filtrar por búsqueda (oficina, practicantes, descripción)
            if (search) {
                filtered = filtered.filter(inc => {
                    const oficina = (inc.oficina || '').toLowerCase();
                    const sede = (inc.sede || '').toLowerCase();
                    const practicantes = (inc.personal_asignado_nombres || '').toLowerCase();
                    const descripcion = (inc.descripcion_incidente || '').toLowerCase();
                    const tipo = (inc.tipo_incidente || '').toLowerCase();
                    const usuario = (inc.nombre_usuario || '').toLowerCase();

                    return oficina.includes(search) ||
                        sede.includes(search) ||
                        practicantes.includes(search) ||
                        descripcion.includes(search) ||
                        tipo.includes(search) ||
                        usuario.includes(search);
                });
            }

            // Filtrar por prioridad
            if (prioridad) {
                filtered = filtered.filter(inc => inc.prioridad === prioridad);
            }

            // Renderizar resultados
            const container = document.getElementById('incidentesList');
            if (!container) return;

            if (filtered.length === 0) {
                container.innerHTML = '<p style="text-align:center;color:#999;padding:40px;">No se encontraron resultados</p>';
                return;
            }

            container.innerHTML = filtered.map(inc =>
                window.dashboardManager.renderIncidentCard(inc)
            ).join('');

            // Agregar event listeners
            container.querySelectorAll('.incident-card').forEach(card => {
                card.addEventListener('click', (e) => {
                    if (!e.target.closest('.btn-edit') && !e.target.closest('.btn-delete')) {
                        this.showIncidentDetail(card.dataset.id);
                    }
                });

                const btnEdit = card.querySelector('.btn-edit');
                if (btnEdit) {
                    btnEdit.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.showEditModal(card.dataset.id);
                    });
                }

                const btnDelete = card.querySelector('.btn-delete');
                if (btnDelete) {
                    btnDelete.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.eliminarIncidente(card.dataset.id);
                    });
                }
            });
        };

        searchInput.addEventListener('input', applyFilters);
        filterPrioridad.addEventListener('change', applyFilters);
    }


    async showIncidentDetail(id) {
        try {
            const incidente = await dbManager.getIncidente(id);
            if (!incidente) return;

            const modalBody = document.getElementById('modalBody');
            if (!modalBody) return;

            modalBody.innerHTML = `
                <div style="display:grid;gap:15px;">
                    <div><strong>N° Atención:</strong> ${incidente.n_atencion || 'Pendiente'}</div>
                    <div><strong>Fecha:</strong> ${dashboardManager.formatDate(incidente.fecha_incidente)} ${incidente.hora || ''}</div>
                    <div><strong>Usuario:</strong> ${incidente.nombre_usuario || 'No especificado'}</div>
                    <div><strong>Código:</strong> ${incidente.codigo_trabajador || '-'}</div>
                    <div><strong>DNI:</strong> ${incidente.dni || '-'}</div>
                    <div><strong>Oficina:</strong> ${incidente.oficina || 'No especificada'}</div>
                    <div><strong>Sede:</strong> ${incidente.sede || 'No especificada'}</div>
                    <div><strong>Tipo:</strong> ${incidente.tipo_incidente || 'No especificado'}</div>
                    <div><strong>Prioridad:</strong> <span class="badge ${(incidente.prioridad || 'media').toLowerCase()}">${incidente.prioridad || 'Media'}</span></div>
                    <div><strong>Descripción:</strong><br>${incidente.descripcion_incidente || 'Sin descripción'}</div>
                    ${incidente.personal_asignado_nombres ? `<div><strong>Personal:</strong><br>${incidente.personal_asignado_nombres}</div>` : ''}
                    ${incidente.detalle_solucion ? `<div><strong>Solución:</strong><br>${incidente.detalle_solucion}</div>` : ''}
                    ${incidente.observaciones ? `<div><strong>Observaciones:</strong><br>${incidente.observaciones}</div>` : ''}
                    ${incidente.celular_encargado ? `<div><strong>Celular:</strong> ${incidente.celular_encargado}</div>` : ''}
                </div>
            `;

            const pdfBtn = document.getElementById('downloadPdfBtn');
            if (pdfBtn) {
                pdfBtn.onclick = () => this.downloadPDF(incidente);
            }

            this.modal.classList.add('active');

        } catch (error) {
            console.error('Error al mostrar detalle:', error);
        }
    }

    setupModal() {
        if (!this.modal) return;

        const closeBtn = this.modal.querySelector('.modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.modal.classList.remove('active');
            });
        }

        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.modal.classList.remove('active');
            }
        });
    }

    async downloadPDF(incidente) {
        if (!navigator.onLine) {
            alert('⚠️ Necesitas conexión a internet para descargar el PDF');
            return;
        }

        if (!incidente.n_atencion) {
            alert('⚠️ Este incidente aún no está sincronizado');
            return;
        }

        try {
            window.open(`${API_URL}/incidentes/${incidente.id}/pdf`, '_blank');
        } catch (error) {
            console.error('Error al descargar PDF:', error);
            alert('Error al generar el PDF');
        }
    }

    

    /**
 * Mostrar modal de edición de incidente
 */
    async showEditModal(id) {
        try {
            const incidente = await dbManager.getIncidente(id);
            if (!incidente) return;

            const modalBody = document.getElementById('modalBody');
            if (!modalBody) return;

            // Cargar personal para los checkboxes
            const personal = await dbManager.getPersonal();

            modalBody.innerHTML = `
            <form id="editForm" class="edit-form">
                <div class="edit-form-group">
                    <label>N° Atención:</label>
                    <input type="text" value="${incidente.n_atencion || 'Pendiente de sincronización'}" disabled>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;">
                    <div class="edit-form-group">
                        <label>Fecha del Incidente:</label>
                        <input type="date" id="edit_fecha" value="${incidente.fecha_incidente || ''}" required>
                    </div>
                    <div class="edit-form-group">
                        <label>Hora:</label>
                        <input type="time" id="edit_hora" value="${incidente.hora || ''}" required>
                    </div>
                </div>

                <div class="edit-form-group">
                    <label>Usuario:</label>
                    <input type="text" id="edit_usuario" value="${incidente.nombre_usuario || ''}" required>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;">
                    <div class="edit-form-group">
                        <label>Oficina:</label>
                        <input type="text" id="edit_oficina" value="${incidente.oficina || ''}">
                    </div>
                    <div class="edit-form-group">
                        <label>Sede:</label>
                        <input type="text" id="edit_sede" value="${incidente.sede || ''}">
                    </div>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;">
                    <div class="edit-form-group">
                        <label>Tipo de Incidente:</label>
                        <select id="edit_tipo">
                            <option value="Internet" ${incidente.tipo_incidente === 'Internet' ? 'selected' : ''}>Internet</option>
                            <option value="Software" ${incidente.tipo_incidente === 'Software' ? 'selected' : ''}>Software</option>
                            <option value="Hardware" ${incidente.tipo_incidente === 'Hardware' ? 'selected' : ''}>Hardware</option>
                            <option value="Otro" ${incidente.tipo_incidente === 'Otro' ? 'selected' : ''}>Otro</option>
                        </select>
                    </div>
                    <div class="edit-form-group">
                        <label>Prioridad:</label>
                        <select id="edit_prioridad">
                            <option value="Baja" ${incidente.prioridad === 'Baja' ? 'selected' : ''}>Baja</option>
                            <option value="Media" ${incidente.prioridad === 'Media' ? 'selected' : ''}>Media</option>
                            <option value="Alta" ${incidente.prioridad === 'Alta' ? 'selected' : ''}>Alta</option>
                        </select>
                    </div>
                </div>

                <div class="edit-form-group">
                    <label>Descripción del Incidente:</label>
                    <textarea id="edit_descripcion" required>${incidente.descripcion_incidente || ''}</textarea>
                </div>

                <div class="edit-form-group">
                    <label>Personal Asignado (selecciona varios):</label>
                    <div class="checkbox-grid" id="edit_personal_checkboxes">
                        ${personal.map(p => {
                const isChecked = (incidente.personal_asignado_nombres || '').includes(p.nombre);
                return `
                                <div class="checkbox-item">
                                    <input type="checkbox" id="edit_personal_${p.id}" value="${p.nombre}" 
                                           ${isChecked ? 'checked' : ''}>
                                    <label for="edit_personal_${p.id}">${p.nombre}</label>
                                </div>
                            `;
            }).join('')}
                    </div>
                </div>

                
                <div class="edit-form-group">
                    <label>Detalle de Solución:</label>
                    <textarea id="edit_solucion">${incidente.detalle_solucion || ''}</textarea>
                </div>

                <div class="edit-form-group">
                    <label>Observaciones:</label>
                    <textarea id="edit_observaciones">${incidente.observaciones || ''}</textarea>
                </div>

                <div class="edit-form-group">
                    <label>Celular del Encargado:</label>
                    <input type="tel" id="edit_celular" value="${incidente.celular_encargado || ''}" maxlength="9">
                </div>
            </form>
        `;

            // Cambiar título del modal
            const modalTitle = this.modal.querySelector('h2');
            modalTitle.textContent = 'Editar Incidente';

            // Cambiar acciones del modal
            const modalActions = this.modal.querySelector('.modal-actions');
            modalActions.innerHTML = `
            <button class="btn btn-secondary" id="btnCancelarEdit">
                ❌ Cancelar
            </button>
            <button class="btn btn-primary" id="btnGuardarEdit">
                💾 Guardar Cambios
            </button>
        `;

            // Event listeners
            document.getElementById('btnCancelarEdit').addEventListener('click', () => {
                this.modal.classList.remove('active');
            });

            document.getElementById('btnGuardarEdit').addEventListener('click', async () => {
                await this.guardarEdicion(id);
            });

            this.modal.classList.add('active');

        } catch (error) {
            console.error('Error al mostrar modal de edición:', error);
        }
    }

    /**
 * Guardar cambios de edición
 */
    async guardarEdicion(id) {
        try {
            // Recopilar personal seleccionado
            const personalCheckboxes = document.querySelectorAll('#edit_personal_checkboxes input[type="checkbox"]:checked');
            const personalSeleccionado = Array.from(personalCheckboxes).map(cb => cb.value);

            // Crear objeto con los datos actualizados
            const datosActualizados = {
                fecha_incidente: document.getElementById('edit_fecha').value,
                hora: document.getElementById('edit_hora').value,
                nombre_usuario: document.getElementById('edit_usuario').value,
                oficina: document.getElementById('edit_oficina').value,
                sede: document.getElementById('edit_sede').value,
                tipo_incidente: document.getElementById('edit_tipo').value,
                prioridad: document.getElementById('edit_prioridad').value,
                descripcion_incidente: document.getElementById('edit_descripcion').value,
                personal_asignado_nombres: personalSeleccionado.join(', '),
                detalle_solucion: document.getElementById('edit_solucion').value,
                observaciones: document.getElementById('edit_observaciones').value,
                celular_encargado: document.getElementById('edit_celular').value,
                updated_at: new Date().toISOString()
            };

            console.log('💾 Guardando edición:', datosActualizados);

            // Obtener incidente actual
            const incidente = await dbManager.getIncidente(id);

            // Si estamos online, actualizar en el servidor PRIMERO
            if (navigator.onLine) {
                try {
                    const response = await fetch(`${API_URL}/incidentes/${id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(datosActualizados)
                    });

                    if (response.ok) {
                        const result = await response.json();
                        console.log('✅ Servidor actualizó:', result);

                        // Actualizar en IndexedDB con confirmación del servidor
                        Object.assign(incidente, datosActualizados);
                        incidente.synced = true;
                        await dbManager.saveIncidente(incidente);

                        syncManager.showNotification('✅ Cambios guardados y sincronizados', 'success');
                    } else {
                        throw new Error('Error en la respuesta del servidor');
                    }
                } catch (error) {
                    console.error('❌ Error al actualizar en servidor:', error);
                    // Guardar localmente si falla
                    Object.assign(incidente, datosActualizados);
                    incidente.synced = false;
                    await dbManager.saveIncidente(incidente);
                    syncManager.showNotification('💾 Cambios guardados localmente', 'info');
                }
            } else {
                // Sin conexión, guardar localmente
                Object.assign(incidente, datosActualizados);
                incidente.synced = false;
                await dbManager.saveIncidente(incidente);
                syncManager.showNotification('💾 Cambios guardados (se sincronizarán después)', 'info');
            }

            // Cerrar modal y recargar vista
            this.modal.classList.remove('active');

            if (window.dashboardManager) {
                await window.dashboardManager.loadStats();
                await window.dashboardManager.loadRecentIncidents();
            }

            if (this.currentView === 'incidentes') {
                await this.loadIncidentes();
            }

            console.log('✅ Incidente actualizado:', incidente);

        } catch (error) {
            console.error('❌ Error al guardar edición:', error);
            alert('Error al guardar los cambios');
        }
    }


    /**
 * Eliminar incidente
 */
    async eliminarIncidente(id) {
        const confirmacion = confirm('⚠️ ¿Estás seguro de eliminar este incidente?\n\nEsta acción no se puede deshacer.');

        if (!confirmacion) return;

        try {
            // Obtener incidente para mostrar info
            const incidente = await dbManager.getIncidente(id);

            // Eliminar en el servidor si está online
            if (navigator.onLine) {
                try {
                    const response = await fetch(`${API_URL}/incidentes/${id}`, {
                        method: 'DELETE'
                    });

                    if (response.ok) {
                        console.log('✅ Incidente eliminado del servidor');
                    }
                } catch (error) {
                    console.error('❌ Error al eliminar del servidor:', error);
                }
            }

            // Eliminar de IndexedDB
            await dbManager.deleteIncidente(id);

            syncManager.showNotification('✅ Incidente eliminado correctamente', 'success');

            // Recargar vistas
            if (window.dashboardManager) {
                await window.dashboardManager.loadStats();
                await window.dashboardManager.loadRecentIncidents();
            }

            if (this.currentView === 'incidentes') {
                await this.loadIncidentes();
            }

        } catch (error) {
            console.error('❌ Error al eliminar incidente:', error);
            alert('Error al eliminar el incidente');
        }
    }




}


document.addEventListener('DOMContentLoaded', async () => {
    window.appManager = new AppManager();
    await appManager.init();
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('✅ Service Worker registrado'))
            .catch(err => console.log('❌ Error al registrar SW:', err));
    });
}



