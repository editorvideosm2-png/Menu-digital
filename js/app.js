// ============================================================
// EL ASADOR J"A — Lógica del menú digital
// Lee data/menu.json y js/config.js. Sin librerías externas.
// ============================================================
(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var CARRITO_ACTIVO = CFG.CARRITO_ACTIVO !== false;
  // false = menú sin fotos de platos (solo texto)
  var MOSTRAR_FOTOS = CFG.MOSTRAR_FOTOS !== false;
  // Recargos del mini sistema de pedidos (editable en js/config.js)
  var RECARGO_LLEVAR = Number(CFG.RECARGO_LLEVAR_POR_PLATO) || 0; // USD por plato de comida
  var COSTO_DOMICILIO = Number(CFG.COSTO_DOMICILIO) || 0; // USD fijo por pedido a domicilio

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function precioFmt(n) { return "$" + Number(n).toFixed(2); }
  function escapeHtml(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function normalizar(t) {
    return String(t || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function waLink(mensaje) {
    var num = String(CFG.WHATSAPP_NUMBER || "").replace(/[^\d]/g, "");
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(mensaje);
  }

  var platosPorId = {};
  var carrito = {}; // id -> cantidad
  var tipoPedido = "local"; // "local" | "llevar" | "domicilio"
  var ultimoFoco = null;

  /* ---------------- Carrito (con persistencia local) ---------------- */
  function guardarCarrito() {
    try { localStorage.setItem("asador-cart", JSON.stringify(carrito)); } catch (e) {}
  }
  function cargarCarrito() {
    try {
      var guardado = JSON.parse(localStorage.getItem("asador-cart") || "{}");
      if (guardado && typeof guardado === "object") carrito = guardado;
    } catch (e) {}
  }

  /* Tipo de pedido y datos de domicilio (persistentes) */
  function leerDomicilio() {
    function val(id) { var el = $("#" + id); return el ? el.value.trim() : ""; }
    return { nombre: val("domNombre"), direccion: val("domDireccion"), referencia: val("domReferencia") };
  }
  function guardarTipoYDomicilio() {
    try {
      localStorage.setItem("asador-tipo-pedido", tipoPedido);
      localStorage.setItem("asador-domicilio", JSON.stringify(leerDomicilio()));
    } catch (e) {}
  }
  function cargarTipoYDomicilio() {
    try {
      var tipo = localStorage.getItem("asador-tipo-pedido");
      if (["local", "llevar", "domicilio"].indexOf(tipo) !== -1) tipoPedido = tipo;
      var datos = JSON.parse(localStorage.getItem("asador-domicilio") || "{}");
      if (datos && typeof datos === "object") {
        if (datos.nombre) $("#domNombre").value = datos.nombre;
        if (datos.direccion) $("#domDireccion").value = datos.direccion;
        if (datos.referencia) $("#domReferencia").value = datos.referencia;
      }
    } catch (e) {}
    $$('input[name="tipoPedido"]').forEach(function (r) { r.checked = r.value === tipoPedido; });
  }
  function validarDomicilio() {
    if (tipoPedido !== "domicilio") return true;
    var d = leerDomicilio();
    var ok = true, primero = null;
    [["domNombre", d.nombre], ["domDireccion", d.direccion]].forEach(function (par) {
      var el = $("#" + par[0]);
      var valido = !!par[1];
      if (el) el.classList.toggle("campo-error", !valido);
      if (!valido) { ok = false; if (!primero) primero = el; }
    });
    var err = $("#domError");
    if (err) err.hidden = ok;
    if (!ok && primero) primero.focus();
    return ok;
  }

  function totalCarrito() {
    var subtotal = 0, items = 0, comida = 0;
    Object.keys(carrito).forEach(function (id) {
      var p = platosPorId[id];
      if (p && carrito[id] > 0) {
        subtotal += p.precio * carrito[id];
        items += carrito[id];
        if (p.categoria !== "bebidas") comida += carrito[id]; // el recargo para llevar es solo en comida
      }
    });
    var recargo = tipoPedido === "llevar" ? comida * RECARGO_LLEVAR : 0;
    var envio = tipoPedido === "domicilio" && items > 0 ? COSTO_DOMICILIO : 0;
    return { total: subtotal + recargo + envio, subtotal: subtotal, items: items, comida: comida, recargo: recargo, envio: envio };
  }

  function agregarAlPedido(id) {
    if (!CARRITO_ACTIVO || !platosPorId[id]) return;
    carrito[id] = (carrito[id] || 0) + 1;
    guardarCarrito();
    renderCarrito();
  }

  function cambiarCantidad(id, delta) {
    if (!platosPorId[id]) return;
    carrito[id] = (carrito[id] || 0) + delta;
    if (carrito[id] <= 0) delete carrito[id];
    guardarCarrito();
    renderCarrito();
  }

  function renderCarrito() {
    var t = totalCarrito();
    var bar = $("#cartBar");
    document.body.classList.toggle("has-cart", CARRITO_ACTIVO && t.items > 0);
    bar.hidden = !(CARRITO_ACTIVO && t.items > 0);
    $("#cartCount").textContent = t.items;
    $("#cartTotalBar").textContent = precioFmt(t.total);
    $("#drawerTotal").textContent = precioFmt(t.total);
    $("#drawerEmpty").style.display = t.items ? "none" : "";

    // Mini sistema por tipo de pedido: desglose y datos de domicilio
    $("#drawerSubtotal").textContent = precioFmt(t.subtotal);
    $("#lineaRecargo").hidden = !(tipoPedido === "llevar" && t.recargo > 0);
    $("#recargoLabel").textContent = "Para llevar (" + t.comida + " plato(s) x " + precioFmt(RECARGO_LLEVAR) + ")";
    $("#drawerRecargo").textContent = precioFmt(t.recargo);
    $("#lineaEnvio").hidden = !(tipoPedido === "domicilio" && t.envio > 0);
    $("#drawerEnvio").textContent = precioFmt(t.envio);
    $("#datosDomicilio").hidden = tipoPedido !== "domicilio";
    var nota = $("#tipoNota");
    nota.textContent = tipoPedido === "llevar"
      ? "Recargo de " + precioFmt(RECARGO_LLEVAR) + " por plato de comida (no aplica a bebidas)."
      : tipoPedido === "domicilio"
        ? "Envío: " + precioFmt(COSTO_DOMICILIO) + " por pedido. Completa tus datos."
        : "Consumo en el local, sin recargo.";
    nota.hidden = !nota.textContent;

    var lista = $("#drawerList");
    lista.innerHTML = "";
    Object.keys(carrito).forEach(function (id) {
      var p = platosPorId[id];
      if (!p || carrito[id] <= 0) return;
      var li = document.createElement("li");
      li.innerHTML =
        '<div class="d-info"><div class="d-nombre"></div>' +
        '<div class="d-precio"></div></div>' +
        '<div class="qty">' +
        '<button type="button" data-q="-1" aria-label="Quitar uno">−</button>' +
        '<span aria-label="Cantidad"></span>' +
        '<button type="button" data-q="1" aria-label="Agregar uno">+</button>' +
        "</div>";
      $(".d-nombre", li).textContent = p.nombre;
      $(".d-precio", li).textContent = precioFmt(p.precio);
      $("span", li).textContent = carrito[id];
      $$("button", li).forEach(function (b) {
        b.addEventListener("click", function () { cambiarCantidad(id, Number(b.getAttribute("data-q"))); });
      });
      lista.appendChild(li);
    });

        // Mensaje de WhatsApp con el pedido completo
    if (t.items > 0) {
      var lineas = ["Hola El Asador J\"A, quiero pedir:"];
      Object.keys(carrito).forEach(function (id) {
        var p = platosPorId[id];
        if (p) lineas.push("- " + carrito[id] + " x " + nombrePedido(p) + " - " + precioFmt(p.precio * carrito[id]));
      });
      lineas.push("Subtotal: " + precioFmt(t.subtotal));
      if (tipoPedido === "llevar") {
        lineas.push("Tipo: Para llevar");
        if (t.recargo > 0) lineas.push("Recargo para llevar (" + t.comida + " plato(s) x " + precioFmt(RECARGO_LLEVAR) + "): " + precioFmt(t.recargo));
      } else if (tipoPedido === "domicilio") {
        lineas.push("Tipo: A domicilio");
        lineas.push("Envío a domicilio: " + precioFmt(t.envio));
        var d = leerDomicilio();
        if (d.nombre) lineas.push("Nombre: " + d.nombre);
        if (d.direccion) lineas.push("Dirección: " + d.direccion);
        if (d.referencia) lineas.push("Referencia: " + d.referencia);
      } else {
        lineas.push("Tipo: En el local");
      }
      lineas.push("Total: " + precioFmt(t.total));
      $("#drawerWa").href = waLink(lineas.join("\n"));
    } else {
      $("#drawerWa").href = waLink(CFG.MENSAJE_SALUDO || "Hola, quiero pedir");
    }
  }

  /* ---------------- Render del menú ---------------- */
  function nombrePedido(plato) {
    return (plato.grupo ? plato.grupo + " - " : "") + plato.nombre;
  }

  function crearTarjeta(plato) {
    var agotado = plato.disponible === false;
    var compacto = !plato.descripcion;
    // Foto por plato: si imagen es null, la tarjeta va solo con texto
    var tieneFoto = MOSTRAR_FOTOS && !!plato.imagen;
    var article = document.createElement("article");
    article.className = "card" +
      (tieneFoto ? "" : " card-texto") +
      (agotado ? " sin-foto" : "") +
      (compacto && tieneFoto ? " card-compacta" : "");
    article.tabIndex = 0;
    article.setAttribute("role", "button");
    article.dataset.id = plato.id;
    article.setAttribute("aria-label", "Ver detalle de " + nombrePedido(plato));

    var etiquetas = (plato.etiquetas || []).map(function (e) {
      return '<span class="badge">' + escapeHtml(e) + "</span>";
    }).join("");

    var mediaHtml = tieneFoto
      ? '<div class="card-media">' +
          '<img loading="lazy" decoding="async" width="480" height="360" alt="' + escapeHtml(nombrePedido(plato)) + '" src="' + escapeHtml(plato.imagen_thumb || plato.imagen) + '">' +
          etiquetas +
          (agotado ? '<span class="agotado">Agotado</span>' : "") +
        "</div>"
      : "";
    var tagsHtml = !tieneFoto && etiquetas
      ? '<div class="card-tags">' + etiquetas + "</div>"
      : "";

    article.innerHTML =
      mediaHtml +
      '<div class="card-body">' +
        tagsHtml +
        '<h3 class="card-nombre">' + escapeHtml(plato.nombre) + "</h3>" +
        (plato.descripcion ? '<p class="card-desc">' + escapeHtml(plato.descripcion) + "</p>" : "") +
        '<div class="card-foot">' +
          '<span class="precio-pill">' + precioFmt(plato.precio) + "</span>" +
          (agotado ? '<span class="agotado-tag">Agotado</span>' : "") +
          (CARRITO_ACTIVO && !agotado ? '<button type="button" class="btn-add">+ Agregar</button>' : "") +
        "</div>" +
      "</div>";

    function abrir() { abrirModal(plato); }
    article.addEventListener("click", abrir);
    article.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrir(); }
    });
    var btnAdd = $(".btn-add", article);
    if (btnAdd) {
      btnAdd.addEventListener("click", function (ev) {
        ev.stopPropagation();
        agregarAlPedido(plato.id);
        btnAdd.textContent = "✓ Agregado";
        setTimeout(function () { btnAdd.textContent = "+ Agregar"; }, 1100);
      });
    }
    return article;
  }

  function renderMenu(data) {
    var seccionesBox = $("#secciones");
    var nav = $("#catNav");
    seccionesBox.innerHTML = "";
    nav.innerHTML = "";

    // Solo platos con precio visible (los de precio null se ocultan)
    var visibles = (data.platos || []).filter(function (p) { return p.precio !== null && p.precio !== undefined; });
    visibles.forEach(function (p) { platosPorId[p.id] = p; });

    var categoriasConPlatos = (data.categorias || []).filter(function (cat) {
      return visibles.some(function (p) { return p.categoria === cat.id; });
    });

    categoriasConPlatos.forEach(function (cat) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = cat.nombre;
      chip.dataset.target = cat.id;
      chip.addEventListener("click", function () {
        var sec = document.getElementById("sec-" + cat.id);
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      nav.appendChild(chip);

      var sec = document.createElement("section");
      sec.className = "seccion";
      sec.id = "sec-" + cat.id;
      sec.setAttribute("aria-label", cat.nombre);

      var titulo = document.createElement("h2");
      titulo.className = "seccion-titulo";
      titulo.textContent = cat.nombre;
      sec.appendChild(titulo);

      if (cat.descripcion) {
        var desc = document.createElement("p");
        desc.className = "seccion-desc";
        desc.textContent = cat.descripcion;
        sec.appendChild(desc);
      }

      var platosCat = visibles.filter(function (p) { return p.categoria === cat.id; });

      if (cat.subsecciones && cat.subsecciones.length) {
        cat.subsecciones.forEach(function (sub) {
          var platosSub = platosCat.filter(function (p) { return (p.subseccion || p.categoria) === sub.id; });
          if (!platosSub.length) return;
          var bloque = document.createElement("div");
          bloque.className = "subseccion";
          var h3 = document.createElement("h3");
          h3.className = "subseccion-titulo";
          h3.textContent = sub.nombre;
          bloque.appendChild(h3);
          var grid = document.createElement("div");
          grid.className = "grid";
          platosSub.forEach(function (p) { grid.appendChild(crearTarjeta(p)); });
          bloque.appendChild(grid);
          if (sub.id === "cervezas" && CFG.LEYENDA_ALCOHOL) {
            var nota = document.createElement("p");
            nota.className = "nota-legal";
            nota.textContent = CFG.LEYENDA_ALCOHOL;
            bloque.appendChild(nota);
          }
          sec.appendChild(bloque);
        });
      } else {
        var grid = document.createElement("div");
        grid.className = "grid";
        platosCat.forEach(function (p) { grid.appendChild(crearTarjeta(p)); });
        sec.appendChild(grid);
      }

      seccionesBox.appendChild(sec);
    });

    activarScrollspy();
    cargarCarrito();
    // Limpia ids que ya no existan en el menú
    Object.keys(carrito).forEach(function (id) { if (!platosPorId[id]) delete carrito[id]; });
    renderCarrito();
  }

  /* ---------------- Scrollspy de la barra sticky ---------------- */
  function activarScrollspy() {
    var chips = {};
    $$("#catNav .chip").forEach(function (c) { chips[c.dataset.target] = c; });
    if (!("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id.replace("sec-", "");
        $$("#catNav .chip").forEach(function (c) { c.classList.remove("activo"); });
        var chip = chips[id];
        if (chip) {
          chip.classList.add("activo");
          chip.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      });
    }, { rootMargin: "-30% 0px -55% 0px", threshold: 0 });

    $$(".seccion").forEach(function (s) { observer.observe(s); });
    var primero = $("#catNav .chip");
    if (primero) primero.classList.add("activo");
  }

  /* ---------------- Buscador ---------------- */
  function activarBuscador() {
    var input = $("#buscador");
    input.addEventListener("input", function () {
      var q = normalizar(input.value.trim());
      var hayVisibles = false;

      $$(".seccion").forEach(function (sec) {
        var secVisible = false;
        $$(".card", sec).forEach(function (card) {
          var plato = platosPorId[card.dataset.id];
          var texto = normalizar(plato ? (plato.nombre + " " + (plato.descripcion || "") + " " + (plato.grupo || "") + " " + (plato.subseccion || "") + " " + (plato.categoria || "")) : "");
          var mostrar = !q || texto.indexOf(q) !== -1;
          card.style.display = mostrar ? "" : "none";
          if (mostrar) { secVisible = true; hayVisibles = true; }
        });
        sec.style.display = secVisible ? "" : "none";
      });

      $("#noResults").hidden = hayVisibles;
    });
  }

  /* ---------------- Modal de detalle ---------------- */
  function abrirModal(plato) {
    ultimoFoco = document.activeElement;
    var overlay = $("#modalOverlay");
    var agotado = plato.disponible === false;

    var img = $("#modalImg");
    var thumbs = $("#modalThumbs");
    var tieneFoto = MOSTRAR_FOTOS && !!plato.imagen;
    $(".modal").classList.toggle("modal-texto", !tieneFoto);

    if (tieneFoto) {
      img.style.display = "";
      thumbs.style.display = "";
      img.src = plato.imagen;
      img.alt = nombrePedido(plato);
    } else {
      img.style.display = "none";
      img.removeAttribute("src");
      img.alt = "";
      thumbs.style.display = "none";
      thumbs.innerHTML = "";
    }

    $("#modalNombre").textContent = nombrePedido(plato);
    var descEl = $("#modalDesc"); descEl.textContent = plato.descripcion || ""; descEl.style.display = plato.descripcion ? "" : "none";
    $("#modalPrecio").textContent = precioFmt(plato.precio);

    $("#modalTags").innerHTML = (plato.etiquetas || []).map(function (e) {
      return '<span class="tag">' + escapeHtml(e) + "</span>";
    }).join("");

    // Galería: foto principal + foto de detalle (si existe, ej. Alitas)
    thumbs.innerHTML = "";
    if (tieneFoto) {
      var fotos = [plato.imagen];
      if (plato.imagen_detalle) fotos.push(plato.imagen_detalle);
      if (fotos.length > 1) {
        fotos.forEach(function (f, i) {
          var t = document.createElement("img");
          t.src = f; t.alt = "Foto " + (i + 1) + " de " + plato.nombre;
          t.width = 480; t.height = 360;
          if (i === 0) t.classList.add("activa");
          t.addEventListener("click", function () {
            img.src = f;
            $$("img", thumbs).forEach(function (x) { x.classList.remove("activa"); });
            t.classList.add("activa");
          });
          thumbs.appendChild(t);
        });
      }
    }

    var btnAdd = $("#modalAdd");
    btnAdd.hidden = !(CARRITO_ACTIVO && !agotado);
    btnAdd.onclick = function () { agregarAlPedido(plato.id); cerrarModal(); };

    var wa = $("#modalWa");
    wa.style.display = agotado ? "none" : "";
    wa.href = waLink("Hola, quisiera pedir: " + nombrePedido(plato) + " (" + precioFmt(plato.precio) + ")");

    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    $("#modalClose").focus();
  }

  function cerrarModal() {
    $("#modalOverlay").hidden = true;
    document.body.classList.remove("no-scroll");
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }

  /* ---------------- Panel del carrito ---------------- */
  function abrirDrawer() {
    ultimoFoco = document.activeElement;
    $("#drawerOverlay").hidden = false;
    document.body.classList.add("no-scroll");
    $("#drawerClose").focus();
  }
  function cerrarDrawer() {
    $("#drawerOverlay").hidden = true;
    document.body.classList.remove("no-scroll");
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }

  /* ---------------- Brasas del encabezado (canvas ligero) ---------------- */
  function activarBrasas() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var canvas = $("#embers");
    var hero = $(".hero");
    if (!canvas || !hero) return;
    var ctx = canvas.getContext("2d");
    var particulas = [], visible = true, raf = null;

    function resize() {
      canvas.width = hero.clientWidth;
      canvas.height = hero.clientHeight;
    }
    function nueva() {
      return {
        x: Math.random() * canvas.width,
        y: canvas.height + 8,
        r: Math.random() * 2 + .6,
        v: Math.random() * .9 + .3,
        deriva: Math.random() * .6 - .3,
        vida: 1,
        tono: Math.random() < .5 ? "255,150,50" : "255,90,30"
      };
    }
    function paso() {
      if (!visible) { raf = null; return; }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var i = 0; i < particulas.length; i++) {
        var p = particulas[i];
        p.y -= p.v; p.x += p.deriva; p.vida -= .004;
        if (p.y < -10 || p.vida <= 0) { particulas[i] = nueva(); continue; }
        ctx.beginPath();
        ctx.fillStyle = "rgba(" + p.tono + "," + Math.max(p.vida, 0) + ")";
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(paso);
    }
    resize();
    for (var i = 0; i < 26; i++) { var p = nueva(); p.y = Math.random() * canvas.height; particulas.push(p); }
    paso();
    window.addEventListener("resize", resize);
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && !raf) paso();
    }).observe(hero);
  }

  /* ---------------- Footer y enlaces desde config ---------------- */
  function aplicarConfig() {
    var wa = waLink(CFG.MENSAJE_SALUDO || "Hola, quiero ver el menú");
    $("#waFloat").href = wa;
    var heroWa = $("#heroWa");
    if (heroWa) heroWa.href = wa;

    // Aviso visible de recargos (textos desde config.js)
    var aviso = $("#avisoPedidos");
    if (aviso) {
      var partes = [];
      if (RECARGO_LLEVAR > 0) partes.push("Para llevar: +" + precioFmt(RECARGO_LLEVAR) + " por plato de comida");
      if (COSTO_DOMICILIO > 0) partes.push("A domicilio: +" + precioFmt(COSTO_DOMICILIO) + " por pedido");
      aviso.textContent = partes.join(" · ");
      aviso.hidden = !(CARRITO_ACTIVO && partes.length);
    }

    var fh = $("#footerHorario"); if (CFG.HORARIO) { fh.textContent = CFG.HORARIO; } else { fh.style.display = "none"; }
    var fd = $("#footerDireccion"); if (CFG.DIRECCION) { fd.textContent = CFG.DIRECCION; } else { fd.style.display = "none"; }
    if (CFG.TELEFONO) {
      var tel = $("#footerTelefono");
      tel.textContent = "Tel: " + CFG.TELEFONO;
      tel.href = "tel:+593" + String(CFG.TELEFONO).replace(/[^\d]/g, "").replace(/^0/, "");
    } else {
      $("#footerTelefono").style.display = "none";
    }
    if (CFG.MAPS_URL) $("#footerMaps").href = CFG.MAPS_URL;

    var redes = [
      ["Instagram", CFG.INSTAGRAM_URL],
      ["Facebook", CFG.FACEBOOK_URL],
      ["TikTok", CFG.TIKTOK_URL]
    ];
    var box = $("#footerRedes");
    redes.forEach(function (r) {
      if (!r[1]) return;
      var a = document.createElement("a");
      a.href = r[1]; a.target = "_blank"; a.rel = "noopener";
      a.textContent = r[0];
      box.appendChild(a);
    });
  }

  /* ---------------- Inicio ---------------- */
  function init() {
    aplicarConfig();
    activarBuscador();
    activarBrasas();

    if (!CARRITO_ACTIVO) $("#cartBar").hidden = true;

    $("#modalClose").addEventListener("click", cerrarModal);
    $("#modalOverlay").addEventListener("click", function (e) {
      if (e.target === e.currentTarget) cerrarModal();
    });
    $("#cartBar").addEventListener("click", abrirDrawer);
    $("#drawerClose").addEventListener("click", cerrarDrawer);
    $("#drawerOverlay").addEventListener("click", function (e) {
      if (e.target === e.currentTarget) cerrarDrawer();
    });
    $("#drawerClear").addEventListener("click", function () {
      carrito = {}; guardarCarrito(); renderCarrito();
    });

    // Mini sistema: tipo de pedido + datos de domicilio
    cargarTipoYDomicilio();
    $$('input[name="tipoPedido"]').forEach(function (radio) {
      radio.addEventListener("change", function () {
        if (radio.checked) { tipoPedido = radio.value; guardarTipoYDomicilio(); renderCarrito(); }
      });
    });
    ["domNombre", "domDireccion", "domReferencia"].forEach(function (id) {
      var input = $("#" + id);
      if (input) input.addEventListener("input", function () {
        input.classList.remove("campo-error");
        guardarTipoYDomicilio();
        renderCarrito();
      });
    });
    $("#drawerWa").addEventListener("click", function (e) {
      if (!validarDomicilio()) e.preventDefault();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!$("#modalOverlay").hidden) cerrarModal();
      else if (!$("#drawerOverlay").hidden) cerrarDrawer();
    });

    fetch("data/menu.json")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        $("#loading").hidden = true;
        renderMenu(data);
      })
      .catch(function () {
        $("#loading").textContent =
          "No se pudo cargar el menú. " +
          "Si abriste el archivo localmente, ábrelo con un servidor local (ej. Live Server) o súbelo a Vercel.";
      });

    // Service worker (caché offline básico) — solo en http/https
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();