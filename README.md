# TecnoProfes: paso a paso

App para seguir el plan de TecnoProfes entre el 4 de enero y el 30 de junio de 2027. Hecha con HTML, Tailwind y JavaScript. Funciona en GitHub Pages, en celular y computador.

## Qué incluye

- **Hoy:** cinco pasos diarios que llenan la mano de TecnoProfes, tarjetas para anotar varias ventas, servicios, planes, gastos, personas y reseñas, y el cierre del día.
- **Camino:** seis meses como un cable aéreo, avance de metas, logros y la semana contada en voz alta.
- **Vecinos:** 20 papelerías con dirección, enlace a Google Maps, estado y notas.
- **Conversar:** ensayo guiado, objeciones y mensajes de WhatsApp.
- **Vender:** textos para tres kits y siete videos.
- **Plan:** compromisos por mes.
- **plan.html:** plan completo de 6 meses, en otra pestaña y listo para imprimir.

## Archivos

```text
index.html                  App
plan.html                   Plan detallado
datos/plan.json             Metas, festivos y compromisos
datos/papelerias.json       Rutas y papelerías
datos/conversacion.json     Guion, objeciones, kits y videos
css/tailwind.css            Tailwind compilado (no se edita)
css/tailwind-fuente.css     Colores y fuentes
css/estilos.css             Estilos propios
js/almacen.js               Lectura y guardado de los JSON
js/escenas.js               Dibujos
js/app.js                   Pantallas y cálculos
js/plan.js                  Botón de imprimir de plan.html
js/respaldo.js              Copia de los JSON para abrir con doble clic
img/favicon.svg             Ícono
```

## 1. Publicar la app

1. Descomprima el ZIP.
2. En GitHub cree un repositorio, por ejemplo `tecnoprofes-metas`.
3. Elija **Add file > Upload files** y arrastre **el contenido** de la carpeta. `index.html` debe quedar en la raíz.
4. Pulse **Commit changes**.
5. En **Settings > Pages**, elija **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarde.
6. En unos minutos estará en `https://SU-USUARIO.github.io/tecnoprofes-metas/`.

## 2. Guardar su avance en un archivo JSON

Desde el primer uso, la app guarda su avance en formato JSON dentro del navegador. Para tenerlo en un archivo que se actualice solo y se vea igual en todos sus equipos:

1. Cree **otro** repositorio, **privado**, llamado `tecnoprofes-datos`. Marque **Add a README file**.
2. Abra <https://github.com/settings/personal-access-tokens/new>.
3. Ponga una fecha de vencimiento. En **Repository access** elija **Only select repositories** y seleccione solo `tecnoprofes-datos`.
4. En los permisos del repositorio, ponga **Contents** en **Read and write**. Cree la llave y cópiela.
5. En la app pulse **En este equipo**, arriba a la derecha. Escriba su usuario, el repositorio y la llave, y pulse **Conectar y guardar**.
6. Repita el paso 5 en su otro equipo, con la misma llave.

La app crea `registro.json` y lo actualiza unos segundos después de cada cambio. Sin internet guarda en el equipo y envía los cambios al volver la conexión. Si anota entradas del mismo día en dos equipos, se conservan todas. Si cambia el mismo dato o la misma papelería, queda el cambio más reciente.

### Cuide la llave

- No la escriba en ningún archivo ni la suba a GitHub. Solo se pega en la app.
- Queda en el navegador de cada equipo. No conecte equipos prestados.
- Si pierde un equipo, elimine la llave en GitHub y cree otra.
- La app no se conecta a repositorios públicos, para que sus ventas no queden a la vista.

## Privacidad

La app publicada es visible para quien tenga la dirección. Eso incluye metas, papelerías, guion y `plan.html`. Sus ventas, notas y nombres no están ahí: viven en su navegador y en el repositorio privado. No suba un `registro.json` al repositorio de la app.

## Anotar antes del inicio

Puede anotar desde 60 días antes de la fecha de inicio. Esas entradas se guardan y se ven en **Hoy**, bajo «Antes del inicio», y suman en la meta del primer mes y en el total.

## Cambiar la fecha de inicio

1. En `datos/plan.json`, ponga la misma fecha en `"inicio"` y en el primer `"desde"`, dentro de Enero. Use el formato `2027-01-04`.
2. En `datos/papelerias.json`, cambie la `"fecha"` de cada ruta.
3. Las fechas escritas en `plan.html` se cambian aparte.

La fecha de inicio debe quedar dentro de enero de 2027.

## Al cambiar archivos de css/ o js/

Suba el número `?v=4` en `index.html` a `?v=5`, y así cada vez. Con eso los navegadores cargan todos los archivos nuevos a la vez.

## Editar metas o textos

Cambie los archivos de la carpeta `datos/` y súbalos. No cambie los `id` ni el orden de los compromisos: con ellos se guarda su avance. `plan.html` se edita aparte.

Al abrir `index.html` con doble clic se usa `js/respaldo.js`, porque el navegador bloquea los JSON locales. Para probar sus cambios en el computador, use un servidor:

```bash
python -m http.server 8000
```

y abra `http://localhost:8000`.

Si agrega clases nuevas de Tailwind:

```bash
npm install --no-save tailwindcss@4 @tailwindcss/cli@4
npx @tailwindcss/cli -i css/tailwind-fuente.css -o css/tailwind.css --minify
```

No suba `node_modules`.
