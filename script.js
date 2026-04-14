// 1. Memoria de la aplicación
let cotizaciones = JSON.parse(localStorage.getItem('cotizaciones_guardadas')) || [];
let editandoId = null;

// Capturamos los elementos del formulario
const formulario = document.getElementById('formulario-cotizacion');
const inputFecha = document.getElementById('fecha');
const inputProducto = document.getElementById('producto');
const inputProveedor = document.getElementById('proveedor');
const inputPrecio = document.getElementById('precio');
const inputObservaciones = document.getElementById('observaciones');

// Capturamos elementos de la tabla y controles
const cuerpoTabla = document.getElementById('cuerpo-tabla');
const buscador = document.getElementById('buscador');
const selectorOrdenar = document.getElementById('ordenar');

// Setear fecha de hoy por defecto al cargar la página
function setearFechaHoy() {
    const hoy = new Date().toISOString().split('T')[0];
    inputFecha.value = hoy;
}
setearFechaHoy();

// 2. Función para dar formato prolijo al texto (Mayúscula inicial)
function darFormatoProlijo(texto) {
    // Convierte "resma a4" en "Resma A4"
    return texto.replace(/\b\w/g, letra => letra.toUpperCase());
}

// 3. Guardar cotización
formulario.addEventListener('submit', function(evento) {
    evento.preventDefault(); 

    const nuevaCotizacion = {
        id: editandoId ? editandoId : Date.now(),
        fecha: inputFecha.value,
        producto: inputProducto.value.trim().toLowerCase(), // Guardamos en minúscula para la lógica
        proveedor: inputProveedor.value.trim(),
        precio: parseFloat(inputPrecio.value),
        observaciones: inputObservaciones.value.trim()
    };

    if (editandoId) {
        const indice = cotizaciones.findIndex(c => c.id === editandoId);
        cotizaciones[indice] = nuevaCotizacion;
        editandoId = null;
        document.getElementById('btn-guardar').textContent = "Guardar Cotización";
    } else {
        cotizaciones.push(nuevaCotizacion);
    }

    localStorage.setItem('cotizaciones_guardadas', JSON.stringify(cotizaciones));
    
    formulario.reset();
    setearFechaHoy(); // Volvemos a poner la fecha de hoy
    actualizarPantalla();
});

// 4. Mostrar datos en la tabla y actualizar resumen
function actualizarPantalla() {
    cuerpoTabla.innerHTML = ''; 

    // --- PARTE A: ACTUALIZAR EL DASHBOARD (RESUMEN) ---
    document.getElementById('resumen-total').textContent = cotizaciones.length;
    
    // Contamos proveedores únicos usando un "Set" (que no admite repetidos)
    const proveedoresUnicos = new Set(cotizaciones.map(cot => cot.proveedor.toLowerCase()));
    document.getElementById('resumen-proveedores').textContent = proveedoresUnicos.size;

    // Buscamos el precio más bajo de todos los registros
    if (cotizaciones.length > 0) {
        const precioMinimoGlobal = Math.min(...cotizaciones.map(cot => cot.precio));
        document.getElementById('resumen-mejor-precio').textContent = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(precioMinimoGlobal);
    } else {
        document.getElementById('resumen-mejor-precio').textContent = "$0,00";
    }

    // --- PARTE B: ACTUALIZAR LA TABLA ---
    const textoBuscador = buscador.value.toLowerCase();
    const orden = selectorOrdenar.value;

    let listaFiltrada = cotizaciones.filter(cot => 
        cot.producto.includes(textoBuscador) || 
        cot.proveedor.toLowerCase().includes(textoBuscador)
    );

    if (orden === 'menor-precio') {
        listaFiltrada.sort((a, b) => a.precio - b.precio);
    } else if (orden === 'mayor-precio') {
        listaFiltrada.sort((a, b) => b.precio - a.precio);
    }

    // Encontrar el precio más barato POR PRODUCTO para pintarlo de verde
    const preciosMasBaratos = {};
    listaFiltrada.forEach(cot => {
        if (!preciosMasBaratos[cot.producto] || cot.precio < preciosMasBaratos[cot.producto]) {
            preciosMasBaratos[cot.producto] = cot.precio;
        }
    });

    // Dibujamos las filas
    listaFiltrada.forEach(cot => {
        const fila = document.createElement('tr');
        const esElMasBarato = (cot.precio === preciosMasBaratos[cot.producto]);
        
        if (esElMasBarato) {
            fila.classList.add('mejor-precio');
        }

        const precioFormateado = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(cot.precio);
        
        // Damos la vuelta a la fecha para que se lea (Día/Mes/Año) en vez de (Año/Mes/Día)
        const fechaFormateada = cot.fecha.split('-').reverse().join('/');

        fila.innerHTML = `
            <td>${fechaFormateada}</td>
            <td style="font-weight: bold;">${darFormatoProlijo(cot.producto)}</td>
            <td>${darFormatoProlijo(cot.proveedor)} ${esElMasBarato ? '<span class="etiqueta-barato">MEJOR OPCIÓN</span>' : ''}</td>
            <td style="font-weight: bold;">${precioFormateado}</td>
            <td class="observacion-texto">${cot.observaciones ? cot.observaciones : '-'}</td>
            <td>
                <button class="btn-accion btn-editar" onclick="editarCotizacion(${cot.id})">Editar</button>
                <button class="btn-accion btn-eliminar" onclick="eliminarCotizacion(${cot.id})">Borrar</button>
            </td>
        `;
        cuerpoTabla.appendChild(fila);
    });
}

// 5. Borrar y Editar
function eliminarCotizacion(id) {
    if(confirm("¿Seguro que querés borrar esta cotización?")) {
        cotizaciones = cotizaciones.filter(cot => cot.id !== id);
        localStorage.setItem('cotizaciones_guardadas', JSON.stringify(cotizaciones));
        actualizarPantalla();
    }
}

function editarCotizacion(id) {
    const cotizacion = cotizaciones.find(c => c.id === id);
    inputFecha.value = cotizacion.fecha;
    inputProducto.value = darFormatoProlijo(cotizacion.producto);
    inputProveedor.value = cotizacion.proveedor;
    inputPrecio.value = cotizacion.precio;
    inputObservaciones.value = cotizacion.observaciones;
    
    editandoId = id;
    document.getElementById('btn-guardar').textContent = "Actualizar Cotización";
}

// Escuchamos el buscador
buscador.addEventListener('input', actualizarPantalla);
selectorOrdenar.addEventListener('change', actualizarPantalla);

// Arrancamos la aplicación
actualizarPantalla();