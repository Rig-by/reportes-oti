// ========================================
// Practicantes Manager - Gestión de practicantes OTI
// ========================================

class PracticantesManager {
    constructor() {
        this.practicanteEditando = null;
        this.setupEventListeners();
    }

    setupEventListeners() {
        const form = document.getElementById('practicanteForm');
        const btnCancelar = document.getElementById('btnCancelarPracticante');

        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.guardarPracticante();
            });
        }

        if (btnCancelar) {
            btnCancelar.addEventListener('click', () => {
                this.cancelarEdicion();
            });
        }
    }

    async cargarPracticantes() {
        try {
            let practicantes = [];

            // Intentar cargar del servidor si está online
            if (navigator.onLine) {
                const response = await fetch(`${API_URL}/personal`);
                if (response.ok) {
                    practicantes = await response.json();
                    // Cachear en IndexedDB
                    await dbManager.cachePersonal(practicantes);
                }
            } else {
                // Cargar desde IndexedDB
                practicantes = await dbManager.getPersonal();
            }

            this.renderPracticantes(practicantes);

        } catch (error) {
            console.error('Error al cargar practicantes:', error);
            // Intentar desde cache
            const practicantes = await dbManager.getPersonal();
            this.renderPracticantes(practicantes);
        }
    }

    renderPracticantes(practicantes) {
        const container = document.getElementById('practicantesList');
        if (!container) return;

        if (practicantes.length === 0) {
            container.innerHTML = '<p style="text-align:center;color:#999;">No hay practicantes registrados</p>';
            return;
        }

        container.innerHTML = practicantes.map(p => `
            <div class="practicante-item ${p.activo ? '' : 'inactivo'}" data-id="${p.id}">
                <div class="practicante-info">
                    <h4>${p.nombre}</h4>
                    <p>
                        ${p.email ? `📧 ${p.email}` : ''}
                        ${p.especialidad ? `• 🔧 ${p.especialidad}` : ''}
                        ${!p.activo ? '• ⚠️ Inactivo' : ''}
                    </p>
                </div>
                <div class="practicante-actions">
                    <button class="btn-icon edit" onclick="practicantesManager.editarPracticante(${p.id})" title="Editar">
                        ✏️
                    </button>
                    <button class="btn-icon toggle" onclick="practicantesManager.toggleActivo(${p.id}, ${p.activo})" 
                            title="${p.activo ? 'Desactivar' : 'Activar'}">
                        ${p.activo ? '🔒' : '✅'}
                    </button>
                    <button class="btn-icon delete" onclick="practicantesManager.eliminarPracticante(${p.id})" title="Eliminar">
                        🗑️
                    </button>
                </div>
            </div>
        `).join('');
    }

    async guardarPracticante() {
        const id = document.getElementById('practicante_id').value;
        const nombre = document.getElementById('practicante_nombre').value.trim();
        const email = document.getElementById('practicante_email').value.trim();
        const especialidad = document.getElementById('practicante_especialidad').value.trim();

        if (!nombre) {
            alert('⚠️ El nombre es obligatorio');
            return;
        }

        const datos = { nombre, email, especialidad, activo: true };

        try {
            let response;

            if (id) {
                // Actualizar existente
                response = await fetch(`${API_URL}/personal/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
            } else {
                // Crear nuevo
                response = await fetch(`${API_URL}/personal`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
            }

            if (response.ok) {
                syncManager.showNotification(`✅ Practicante ${id ? 'actualizado' : 'agregado'} correctamente`, 'success');
                this.cancelarEdicion();
                await this.cargarPracticantes();
                
                // Actualizar formulario de nuevo incidente
                if (window.formsManager) {
                    await formsManager.loadFormData();
                }
            } else {
                throw new Error('Error en el servidor');
            }

        } catch (error) {
            console.error('Error al guardar practicante:', error);
            alert('❌ Error al guardar el practicante');
        }
    }

    async editarPracticante(id) {
        try {
            const response = await fetch(`${API_URL}/personal/${id}`);
            if (!response.ok) throw new Error('No se pudo cargar el practicante');

            const practicante = await response.json();

            document.getElementById('practicante_id').value = practicante.id;
            document.getElementById('practicante_nombre').value = practicante.nombre;
            document.getElementById('practicante_email').value = practicante.email || '';
            document.getElementById('practicante_especialidad').value = practicante.especialidad || '';

            // Cambiar título del formulario
            document.querySelector('.practicante-form-container h3').textContent = '✏️ Editar Practicante';

            this.practicanteEditando = id;

        } catch (error) {
            console.error('Error al cargar practicante:', error);
            alert('❌ Error al cargar los datos del practicante');
        }
    }

    async toggleActivo(id, estadoActual) {
        const confirmacion = confirm(`¿${estadoActual ? 'Desactivar' : 'Activar'} este practicante?`);
        if (!confirmacion) return;

        try {
            const response = await fetch(`${API_URL}/personal/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ activo: !estadoActual })
            });

            if (response.ok) {
                syncManager.showNotification('✅ Estado actualizado', 'success');
                await this.cargarPracticantes();
            }

        } catch (error) {
            console.error('Error al cambiar estado:', error);
            alert('❌ Error al actualizar el estado');
        }
    }

    async eliminarPracticante(id) {
        const confirmacion = confirm('⚠️ ¿Estás seguro de eliminar este practicante?\n\nEsta acción no se puede deshacer.');
        if (!confirmacion) return;

        try {
            const response = await fetch(`${API_URL}/personal/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                syncManager.showNotification('✅ Practicante eliminado', 'success');
                await this.cargarPracticantes();
                
                // Actualizar formulario
                if (window.formsManager) {
                    await formsManager.loadFormData();
                }
            }

        } catch (error) {
            console.error('Error al eliminar:', error);
            alert('❌ Error al eliminar el practicante');
        }
    }

    cancelarEdicion() {
        document.getElementById('practicanteForm').reset();
        document.getElementById('practicante_id').value = '';
        document.querySelector('.practicante-form-container h3').textContent = '➕ Agregar Practicante';
        this.practicanteEditando = null;
    }
}

// Instancia global
window.practicantesManager = null;
