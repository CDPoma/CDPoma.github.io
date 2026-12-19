/*
 * Motor común de las páginas de ScreenOn: idioma, botones de descarga y datos del QR.
 *
 * Sin dependencias ni rastreadores. El HTML trae el texto en español, así que se lee bien sin JavaScript y lo ven los
 * buscadores; este script solo sustituye los textos por los del idioma del navegador (diccionarios en idiomas/<código>.js).
 *
 * Marcas que entiende el HTML:
 *   data-i18n="clave"          sustituye el texto del elemento
 *   data-i18n-content="clave"  sustituye el atributo content (meta description, Open Graph)
 *   data-i18n-aria="clave"     sustituye aria-label
 *   data-tienda="ios|android|mac|win"  enlace de descarga que se enseña si config.js trae su URL
 *   data-bloque="movil|pc"     grupo de botones que se oculta si no se enseña ninguno
 *   #descargas[data-modo]      "app" (todo), "e" (emparejar) o "d" (desbloquear)
 *   #nombre-aparato            nombre del ordenador que viene en el QR (#…&nm=…)
 */
(function () {
  "use strict";

  var POR_DEFECTO = "es";
  var IDIOMAS = [
    { codigo: "es", nombre: "Español" },
    { codigo: "es-419", nombre: "Español (Latinoamérica)" },
    { codigo: "en", nombre: "English" },
    { codigo: "pt-BR", nombre: "Português (Brasil)" },
    { codigo: "de", nombre: "Deutsch" },
    { codigo: "fr", nombre: "Français" },
    { codigo: "it", nombre: "Italiano" },
    { codigo: "ja", nombre: "日本語" },
    { codigo: "ko", nombre: "한국어" },
    { codigo: "zh-Hans", nombre: "简体中文" }
  ];
  var CLAVE_ELEGIDO = "screenon-idioma";

  // Carpeta donde vive este script: de ahí cuelgan idiomas/ y, desde cualquier página (raíz, e/, d/), se resuelve igual.
  var BASE = (function () {
    var s = document.currentScript;
    return s && s.src ? s.src.replace(/[^\/]*$/, "") : "";
  })();

  var textos = (window.SCREENON_TEXTOS = window.SCREENON_TEXTOS || {});

  function esValido(codigo) {
    return IDIOMAS.some(function (i) { return i.codigo === codigo; });
  }

  /** Idioma del navegador → uno de los 10. El español de España es "es"; el resto del español, "es-419". */
  function deNavegador() {
    var lista = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var n = 0; n < lista.length; n++) {
      var etiqueta = String(lista[n] || "").toLowerCase();
      var base = etiqueta.split("-")[0];
      if (base === "es") return (etiqueta === "es" || etiqueta === "es-es") ? "es" : "es-419";
      if (base === "pt") return "pt-BR";
      if (base === "zh") return "zh-Hans";
      if (esValido(base)) return base;
    }
    return POR_DEFECTO;
  }

  function guardado() {
    try { return sessionStorage.getItem(CLAVE_ELEGIDO); } catch (e) { return null; }
  }

  function recordar(codigo) {
    try { sessionStorage.setItem(CLAVE_ELEGIDO, codigo); } catch (e) { /* navegador sin almacenamiento: no pasa nada */ }
  }

  function cargar(codigo, listo) {
    if (textos[codigo]) { listo(); return; }
    var s = document.createElement("script");
    s.src = BASE + "idiomas/" + codigo + ".js";
    s.onload = listo;
    // Si el diccionario no carga se queda el español del HTML: mejor eso que una página vacía.
    s.onerror = function () { /* sin diccionario */ };
    document.head.appendChild(s);
  }

  function aplicar(codigo) {
    var t = textos[codigo];
    if (!t) return;
    document.documentElement.lang = codigo;
    each("[data-i18n]", function (el) {
      var v = t[el.getAttribute("data-i18n")];
      if (typeof v === "string") el.textContent = v;
    });
    each("[data-i18n-content]", function (el) {
      var v = t[el.getAttribute("data-i18n-content")];
      if (typeof v === "string") el.setAttribute("content", v);
    });
    each("[data-i18n-aria]", function (el) {
      var v = t[el.getAttribute("data-i18n-aria")];
      if (typeof v === "string") el.setAttribute("aria-label", v);
    });
    var selector = document.getElementById("selector-idioma");
    if (selector) selector.value = codigo;
  }

  function each(consulta, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(consulta), fn);
  }

  function ponerIdioma(codigo, recuerda) {
    if (!esValido(codigo)) codigo = POR_DEFECTO;
    if (recuerda) recordar(codigo);
    cargar(codigo, function () { aplicar(codigo); });
  }

  function montarSelector() {
    var selector = document.getElementById("selector-idioma");
    if (!selector) return;
    IDIOMAS.forEach(function (i) {
      var o = document.createElement("option");
      o.value = i.codigo;
      o.textContent = i.nombre;
      selector.appendChild(o);
    });
    selector.addEventListener("change", function () { ponerIdioma(selector.value, true); });
  }

  /** Dónde está el visitante, para enseñarle solo el botón que le sirve. */
  function plataforma() {
    var ua = navigator.userAgent || "";
    if (/android/i.test(ua)) return "android";
    if (/iPhone|iPod|iPad/i.test(ua)) return "ios";
    // Los iPad recientes se identifican como Mac de escritorio: lo delata la pantalla táctil.
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return "ios";
    if (/Mac/i.test(ua)) return "mac";
    if (/Windows/i.test(ua)) return "win";
    return "otro";
  }

  function enlaceDe(tienda) {
    var enlaces = (window.SCREENON_CONFIG && window.SCREENON_CONFIG.enlaces) || {};
    var url = { ios: enlaces.appStore, android: enlaces.googlePlay, mac: enlaces.mac, win: enlaces.windows }[tienda];
    // Solo https: un enlace mal puesto en config.js nunca debe poder ejecutar nada.
    return typeof url === "string" && /^https:\/\//.test(url) ? url : "";
  }

  /** ¿Este botón se enseña a este visitante, según la página en la que está? */
  function toca(tienda, modo, donde) {
    if (modo === "app") return true;
    var esMovil = donde === "ios" || donde === "android";
    if (esMovil) return (tienda === "ios" || tienda === "android") && tienda === donde;
    // Ordenador: en «e» sirven las descargas de ordenador y las del móvil; en «d» solo las del móvil (el QR se lee con él).
    if (modo === "d") return tienda === "ios" || tienda === "android";
    return true;
  }

  function montarDescargas() {
    var caja = document.getElementById("descargas");
    if (!caja) return;
    var modo = caja.getAttribute("data-modo") || "app";
    var donde = plataforma();
    var alguno = false;

    each("#descargas [data-tienda]", function (a) {
      var tienda = a.getAttribute("data-tienda");
      var url = enlaceDe(tienda);
      var visible = url !== "" && toca(tienda, modo, donde);
      if (visible) { a.href = url; alguno = true; }
      a.hidden = !visible;
    });
    each("#descargas [data-bloque]", function (bloque) {
      bloque.hidden = !bloque.querySelector("[data-tienda]:not([hidden])");
    });
    var pronto = caja.querySelector("[data-pronto]");
    if (pronto) pronto.hidden = alguno;

    // En «d» un ordenador no puede leer el QR: se le avisa de que lo lea con el móvil.
    var aviso = document.getElementById("aviso-movil");
    if (aviso) aviso.hidden = !(modo === "d" && donde !== "ios" && donde !== "android");
  }

  /** El QR de emparejar lleva el nombre del ordenador en el fragmento; se enseña solo como texto y no sale del navegador. */
  function montarNombreDelQr() {
    var destino = document.getElementById("nombre-aparato");
    if (!destino) return;
    var nombre = "";
    try {
      nombre = new URLSearchParams(location.hash.replace(/^#/, "")).get("nm") || "";
    } catch (e) { nombre = ""; }
    // Sin caracteres de control ni longitudes raras: es texto de un enlace que puede haber escrito cualquiera.
    nombre = nombre.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 60);
    var fila = document.getElementById("fila-aparato");
    if (nombre === "") { if (fila) fila.hidden = true; return; }
    destino.textContent = nombre;
    if (fila) fila.hidden = false;
  }

  function arrancar() {
    montarSelector();
    montarDescargas();
    montarNombreDelQr();
    var elegido = guardado();
    // Una página con idioma propio (en.html) arranca en él y no en el del navegador; el selector sigue mandando.
    var propio = document.documentElement.getAttribute("data-idioma-inicial");
    ponerIdioma(esValido(elegido) ? elegido : (esValido(propio) ? propio : deNavegador()), false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
  else arrancar();
})();
