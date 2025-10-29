// ========================================
// Forms Manager - Manejo de formularios
// ========================================

class FormsManager {
    constructor() {
        this.form = document.getElementById('incidenteForm');
        this.selectedPersonal = [];

        if (this.form) {
            this.setupFormHandlers();
            this.loadFormData();
            this.setupConditionalFields();
        } else {
            console.warn('⚠️ Formulario no encontrado en esta vista');
        }
    }

    /**
     * Configurar campos condicionales
     */
    setupConditionalFields() {
        const sedeSelect = document.getElementById('sede');
        const sedeOtroContainer = document.getElementById('sedeOtroContainer');
        const sedeOtroInput = document.getElementById('sedeOtro');

        if (sedeSelect && sedeOtroContainer) {
            sedeSelect.addEventListener('change', (e) => {
                if (e.target.value === 'Otro') {
                    sedeOtroContainer.style.display = 'block';
                    sedeOtroInput.required = true;
                } else {
                    sedeOtroContainer.style.display = 'none';
                    sedeOtroInput.required = false;
                    sedeOtroInput.value = '';
                }
            });
        }
    }

    /**
     * Cargar datos para el formulario
     */
    async loadFormData() {
        try {
            console.log('📋 Cargando datos del formulario...');

            // Cargar usuarios para autocomplete
            const usuarios = await dbManager.getUsuarios();
            this.populateDatalist('usuariosList', usuarios.map(u => ({
                value: u.codigo,
                label: `${u.codigo} - ${u.nombre}`
            })));

            // Cargar personal técnico con checkboxes
            const personal = await dbManager.getPersonal();
            console.log('👥 Personal obtenido:', personal);
            
            this.populatePersonalCheckboxes(personal);

        } catch (error) {
            console.error('❌ Error al cargar datos del formulario:', error);
        }
    }

    /**
     * Crear checkboxes para personal técnico
     */
    populatePersonalCheckboxes(personal) {
        const container = document.getElementById('personalCheckboxes');
        if (!container) {
            console.error('❌ No se encontró el contenedor personalCheckboxes');
            return;
        }

        if (personal.length === 0) {
            container.innerHTML = '<p style="color:#999;">No hay personal disponible</p>';
            console.warn('⚠️ No hay personal técnico en la base de datos');
            return;
        }

        console.log(`✅ Cargando ${personal.length} practicantes en checkboxes`);

        container.innerHTML = '';

        personal.forEach(p => {
            const div = document.createElement('div');
            div.className = 'checkbox-item';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `personal_${p.id}`;
            checkbox.value = p.nombre;
            checkbox.name = 'personal[]';

            checkbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    if (!this.selectedPersonal.includes(p.nombre)) {
                        this.selectedPersonal.push(p.nombre);
                    }
                } else {
                    this.selectedPersonal = this.selectedPersonal.filter(n => n !== p.nombre);
                }
                console.log('👥 Personal seleccionado:', this.selectedPersonal);
            });

            const label = document.createElement('label');
            label.htmlFor = `personal_${p.id}`;
            label.textContent = p.nombre;

            div.appendChild(checkbox);
            div.appendChild(label);
            container.appendChild(div);
        });
    }

    /**
     * Poblar datalist para autocomplete
     */
    populateDatalist(datalistId, options) {
        const datalist = document.getElementById(datalistId);
        if (!datalist) return;

        datalist.innerHTML = '';
        options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option.value;
            optionElement.textContent = option.label || option.value;
            datalist.appendChild(optionElement);
        });
    }

    /**
     * Auto-llenar datos del usuario
     */
    async autoFillUserData(codigo) {
        if (!codigo) return;

        try {
            const usuarios = await dbManager.getUsuarios();
            const usuario = usuarios.find(u => u.codigo === codigo);

            if (usuario) {
                document.getElementById('dni').value = usuario.dni || '';
                document.getElementById('nombreUsuario').value = usuario.nombre || '';
                document.getElementById('oficina').value = usuario.oficina || '';

                console.log('✅ Datos del usuario auto-completados');
            }
        } catch (error) {
            console.error('Error al auto-llenar datos:', error);
        }
    }

    /**
     * Establecer valores por defecto
     */
    setDefaultValues() {
        if (!this.form) return;

        const now = new Date();
        const fecha = now.toISOString().split('T')[0];
        const hora = now.toTimeString().split(' ')[0].substring(0, 5);

        const fechaInput = document.getElementById('fechaIncidente');
        const horaInput = document.getElementById('horaIncidente');
        const prioridadInput = document.getElementById('prioridad');

        if (fechaInput) fechaInput.value = fecha;
        if (horaInput) horaInput.value = hora;
        if (prioridadInput) prioridadInput.value = 'Media';
    }

    /**
     * Obtener datos del formulario
     */
    getFormData() {
        const formData = new FormData(this.form);
        const data = {};

        for (let [key, value] of formData.entries()) {
            if (key !== 'personal[]') {
                const backendKey = this.convertFieldName(key);
                data[backendKey] = value;
            }
        }

        // Manejar sede con "Otro"
        if (data.sede === 'Otro') {
            const sedeOtro = document.getElementById('sedeOtro').value;
            data.sede = sedeOtro || 'Otro (no especificado)';
        }

        // IMPORTANTE: Capturar personal DIRECTAMENTE de los checkboxes
        const personalCheckboxes = document.querySelectorAll('#personalCheckboxes input[type="checkbox"]:checked');
        const personalSeleccionado = Array.from(personalCheckboxes).map(cb => cb.value);
        
        data.personal_asignado_nombres = personalSeleccionado.join(', ');

        console.log('👥 Personal capturado:', personalSeleccionado);
        console.log('📦 Datos del formulario:', data);

        // Timestamps
        data.created_at = new Date().toISOString();
        data.updated_at = new Date().toISOString();

        return data;
    }

    /**
     * Convertir nombres de campos del formulario al backend
     */
    convertFieldName(fieldName) {
        const fieldMap = {
            'fechaIncidente': 'fecha_incidente',
            'horaIncidente': 'hora',
            'codigoTrabajador': 'codigo_trabajador',
            'nombreUsuario': 'nombre_usuario',
            'tipoIncidente': 'tipo_incidente',
            'descripcionIncidente': 'descripcion_incidente',
            'personalAsignado': 'personal_asignado_nombres',
            'detalleSolucion': 'detalle_solucion',
            'celularEncargado': 'celular_encargado'
        };

        return fieldMap[fieldName] || fieldName;
    }

    /**
     * Validar formulario
     */
    validateForm(data) {
        const errors = [];

        if (!data.descripcion_incidente) {
            errors.push('La descripción del incidente es requerida');
        }

        if (!data.fecha_incidente) {
            errors.push('La fecha del incidente es requerida');
        }

        if (!data.hora) {
            errors.push('La hora es requerida');
        }

        // Validar DNI si está presente
        if (data.dni && data.dni.length !== 8) {
            errors.push('El DNI debe tener 8 dígitos');
        }

        // Validar celular si está presente
        if (data.celular_encargado && data.celular_encargado.length !== 9) {
            errors.push('El celular debe tener 9 dígitos');
        }

        return errors;
    }

    /**
     * Limpiar formulario
     */
    resetForm() {
        this.form.reset();
        this.selectedPersonal = [];

        // Desmarcar todos los checkboxes
        const checkboxes = document.querySelectorAll('#personalCheckboxes input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = false);

        // Ocultar campo "Otro"
        const sedeOtroContainer = document.getElementById('sedeOtroContainer');
        if (sedeOtroContainer) {
            sedeOtroContainer.style.display = 'none';
        }

        this.setDefaultValues();
    }

    /**
     * Manejar envío del formulario
     */
    async handleSubmit() {
        try {
            const formData = this.getFormData();

            // Validar que tenga personal asignado
            if (!formData.personal_asignado_nombres || formData.personal_asignado_nombres.trim() === '') {
                const confirmar = confirm('⚠️ No has seleccionado personal asignado.\n¿Deseas continuar de todas formas?');
                if (!confirmar) return;
            }

            const errors = this.validateForm(formData);
            if (errors.length > 0) {
                alert('Errores en el formulario:\n' + errors.join('\n'));
                return;
            }

            console.log('💾 Enviando incidente:', formData);

            const incidente = await syncManager.saveIncidente(formData);

            console.log('✅ Incidente guardado:', incidente);

            this.resetForm();

            if (window.dashboardManager) {
                await window.dashboardManager.loadStats();
                await window.dashboardManager.loadRecentIncidents();
            }

            if (window.appManager) {
                window.appManager.showView('incidentes');
                await window.appManager.loadIncidentes();
            }

        } catch (error) {
            console.error('❌ Error al guardar incidente:', error);
            alert('Error al guardar el incidente. Inténtalo de nuevo.');
        }
    }

    /**
     * Configurar event handlers del formulario
     */
    setupFormHandlers() {
        if (!this.form) return;

        this.form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleSubmit();
        });

        this.form.addEventListener('reset', () => {
            this.resetForm();
        });

        const codigoInput = document.getElementById('codigoTrabajador');
        if (codigoInput) {
            codigoInput.addEventListener('change', async (e) => {
                await this.autoFillUserData(e.target.value);
            });
        }
    }
}

// Instancia global
window.formsManager = null;
