// Variables globales
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];
let productos = [];

// Elementos del DOM
const contenedorDiscografia = document.getElementById("contenedorDiscografia");
const modalContainer = document.getElementById("modal-container");
const verCarritoBtn = document.getElementById("verCarrito");
const contadorCarrito = document.getElementById("contadorCarrito");

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
  obtenerProductos();
  actualizarContador();
});

// Carga de datos
function obtenerProductos() {
  fetch("./data/data.json")
    .then((respuesta) => {
      if (!respuesta.ok) throw new Error("Error en la respuesta de la red");
      return respuesta.json();
    })
    .then((data) => {
      productos = data;
      renderizarProductos(productos);
    })
    .catch(() => mostrarError());
}

// Renderizar tarjetas de catálogo
function renderizarProductos(prods) {
  contenedorDiscografia.innerHTML = "";

  prods.forEach((producto) => {
    const tarjetaDisco = document.createElement("article");
    tarjetaDisco.className = "tarjetaDisco";
    tarjetaDisco.innerHTML = `
      <img class="tarjeta-imagen" src="${producto.img}" alt="${producto.articulo}">
      <div class="tarjeta-info">
        <h2 class="tituloDisco">${producto.articulo}</h2>
        <p class="precio-tarjeta">$ ${producto.precio}</p>
        <button class="boton-agregar" data-id="${producto.id}">Añadir al Carrito</button>
      </div>
    `;
    contenedorDiscografia.appendChild(tarjetaDisco);
  });
}

// Delegación de eventos para agregar al carrito
contenedorDiscografia.addEventListener("click", (e) => {
  if (e.target.classList.contains("boton-agregar")) {
    const idProducto = Number(e.target.dataset.id);
    agregarAlCarrito(idProducto);
  }
});

// Agregar producto al carrito
function agregarAlCarrito(id) {
  const productoSeleccionado = productos.find((prod) => prod.id === id);
  if (!productoSeleccionado) return;

  const productoEnCarrito = carrito.find((prod) => prod.id === id);

  if (productoEnCarrito) {
    productoEnCarrito.unidades++;
    productoEnCarrito.subtotal =
      productoEnCarrito.precio * productoEnCarrito.unidades;
  } else {
    carrito.push({
      id: productoSeleccionado.id,
      articulo: productoSeleccionado.articulo,
      precio: productoSeleccionado.precio,
      img: productoSeleccionado.img, 
      unidades: 1,
      subtotal: productoSeleccionado.precio
    });
  }

  mostrarToast();
  actualizarStorage();
  actualizarContador();
}

// Abrir modal de carrito
verCarritoBtn.addEventListener("click", renderizarCarrito);

function renderizarCarrito() {
  modalContainer.innerHTML = "";
  modalContainer.style.display = "flex";
  modalContainer.setAttribute("aria-hidden", "false");

  const montoTotal = carrito.reduce((acum, prod) => acum + prod.subtotal, 0);

  // Header del Modal
  const modalHeader = document.createElement("div");
  modalHeader.className = "modal-header";
  modalHeader.innerHTML = `
    <span class="total-content">Total: $${montoTotal}</span>
    <button class="modal-header-button" id="cerrarModal">&times;</button>
  `;
  modalContainer.appendChild(modalHeader);

  // Cuerpo del Modal
  const modalBody = document.createElement("div");
  modalBody.className = "modal-body";

  if (carrito.length === 0) {
    modalBody.innerHTML = `<p style="text-align:center; padding: 20px;">El carrito está vacío.</p>`;
  } else {
    carrito.forEach((prod) => {
      const itemCarrito = document.createElement("div");
      itemCarrito.className = "modal-content";
      itemCarrito.innerHTML = `
          <img src="${prod.img}" alt="${prod.articulo}" class="modal-img-thumb">
          <h3>${prod.articulo}</h3>
          <p>$${prod.precio}</p>
          <div class="modal-cantidades">
            <span class="restar" data-id="${prod.id}">➖</span>
            <span>${prod.unidades}</span>
            <span class="sumar" data-id="${prod.id}">➕</span>
          </div>
          <p class="modal-subtotal">$${prod.subtotal}</p>
          <span class="eliminar-unidad" data-id="${prod.id}">❌</span>
        `;
      modalBody.appendChild(itemCarrito);
    });
  }

  modalContainer.appendChild(modalBody);

  // Footer del Modal
  if (carrito.length > 0) {
    const modalFooter = document.createElement("div");
    modalFooter.className = "modal-footer";
    modalFooter.innerHTML = `<button class="finalizar-compra" id="btnFinalizar">Finalizar Compra</button>`;
    modalContainer.appendChild(modalFooter);

    document
      .getElementById("btnFinalizar")
      .addEventListener("click", finalizarCompra);
  }

  // Evento cerrar
  document.getElementById("cerrarModal").addEventListener("click", cerrarModal);
}

// Delegación de eventos dentro del modal (sumar, restar, eliminar)
modalContainer.addEventListener("click", (e) => {
  e.stopPropagation();
  const id = Number(e.target.dataset.id);
  if (!id) return;

  if (e.target.classList.contains("restar")) {
    modificarCantidad(id, -1);
  } else if (e.target.classList.contains("sumar")) {
    modificarCantidad(id, 1);
  } else if (e.target.classList.contains("eliminar-unidad")) {
    eliminarProductoCarrito(id);
  }
});

// Función para modificar cantidades (sumar / restar)
function modificarCantidad(id, cambio) {
  const producto = carrito.find((prod) => prod.id === id);
  if (!producto) return;

  producto.unidades += cambio;

  if (producto.unidades <= 0) {
    // Si la cantidad llega a 0 se elimina
    eliminarProductoCarrito(id);
  } else {
    // Actualizamos subtotal del producto
    producto.subtotal = producto.precio * producto.unidades;
    
    // Actualizamos almacenamiento y badge del header
    actualizarStorage();
    actualizarContador();
    
    // Volvemos a renderizar el carrito SIN modificar modalContainer.style.display
    renderizarCarrito();
  }
}

// Función para eliminar un producto del carrito
function eliminarProductoCarrito(id) {
  carrito = carrito.filter((prod) => prod.id !== id);
  
  actualizarStorage();
  actualizarContador();
  
  // Volvemos a renderizar la lista actualizada dentro del modal que sigue abierto
  renderizarCarrito();
}

function cerrarModal() {
  modalContainer.style.display = "none";
  modalContainer.setAttribute("aria-hidden", "true");
}

// Actualizar contador del badge en el header
function actualizarContador() {
  const totalUnidades = carrito.reduce((acc, prod) => acc + prod.unidades, 0);
  contadorCarrito.innerText = totalUnidades;
}

// Guardar en LocalStorage
function actualizarStorage() {
  localStorage.setItem("carrito", JSON.stringify(carrito));
}

// Finalizar Compra
function finalizarCompra() {
  // Resetear estado del carrito
  carrito = [];
  actualizarStorage();
  actualizarContador();

  // Renderizar pantalla de confirmación nativa dentro del modal
  modalContainer.innerHTML = `
    <div class="modal-header">
      <h2 class="total-content" style="color: #d00f0f;">¡Compra Exitosa!</h2>
      <button class="modal-header-button" id="cerrarModalExito">&times;</button>
    </div>
    <div class="modal-body" style="text-align: center; padding: 40px 20px;">
      <span style="font-size: 3rem; display: block; margin-bottom: 15px;">🎉</span>
      <h3 style="font-size: 1.5rem; margin-bottom: 10px; color: #fff;">¡Muchas gracias por tu compra!</h3>
      <p style="color: #ccc; font-size: 1rem; margin-bottom: 25px;">Procesaremos tu pedido a la brevedad.</p>
      <button class="finalizar-compra" id="btnAceptarExito" style="margin: 0 auto; display: block;">Aceptar</button>
    </div>
  `;

  // Eventos para cerrar el mensaje de éxito
  document
    .getElementById("cerrarModalExito")
    .addEventListener("click", cerrarModal);
  document
    .getElementById("btnAceptarExito")
    .addEventListener("click", cerrarModal);
}

// Notificación Toast
function mostrarToast() {
  Toastify({
    text: "Producto agregado al carrito",
    duration: 2500,
    gravity: "bottom",
    position: "right",
    style: {
      background: "#d00f0f",
      borderRadius: "4px",
    },
  }).showToast();
}

// Mensaje de Error
function mostrarError() {
  Swal.fire({
    icon: "error",
    title: "Error",
    text: "Hubo un problema al cargar los productos. Por favor reintente más tarde.",
  });
}


window.addEventListener("click", (e) => {
  // Comprobamos si el modal está abierto
  if (modalContainer.style.display === "flex") {
    // Si el clic NO fue dentro del modal ni en el botón de abrir carrito
    if (!modalContainer.contains(e.target) && !verCarritoBtn.contains(e.target)) {
      cerrarModal();
    }
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modalContainer.style.display === "flex") {
    cerrarModal();
  }
});