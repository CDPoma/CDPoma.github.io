/*
 * Configuración de las páginas de ScreenOn. Es el ÚNICO sitio donde se ponen los enlaces de descarga.
 *
 * Mientras un enlace esté vacío, su botón no se enseña (las tiendas y las descargas aún no existen). Cuando la app salga,
 * se rellena aquí y las tres páginas (index, e, d) lo recogen solas. Solo se aceptan enlaces https://.
 */
window.SCREENON_CONFIG = {
  enlaces: {
    appStore: "",        // https://apps.apple.com/app/id…  (iPhone y iPad)
    googlePlay: "",      // https://play.google.com/store/apps/details?id=com.screenon.app
    mac: "",             // descarga de ScreenOn para Mac (Developer ID, fuera de la Mac App Store)
    windows: ""          // descarga de ScreenOn para Windows (instalador propio)
  }
};
