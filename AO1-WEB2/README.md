Alumno: Franco Tobar 
Fecha de entrega: 20/04/2026

Punto 2:
A continuación, se explicarán los modulos utilizados, donde se aplican, que hacen y por qué decidí utilizarlos.

Módulo HTTP: Es el módulo que permite crear un servidor web capaz de recibir peticiones (request) y devolver respuestas (response) a través del protocolo HTTP. Sin este módulo no existiría el servidor.

Donde utilizo el código:
import http from "http";

const server = http.createServer(async (req, res) => {
    request -> objeto con la petición que llegó
    response -> objeto que usamos para contruir y enviar la respuesta
})
Por último, se utiliza en server.listen

Métodos utilizados:

http.createServer — Crea la instancia del servidor. El callback se ejecuta
automáticamente cada vez que llega una petición al servidor. 
Recibe dos argumentos: req
(la petición entrante) y res (la respuesta que construiremos).

server.listen - Le indica al servidor en qué puerto escuchar. Una vez
que está listo, ejecuta el callback (en nuestro caso, un console.log de confirmación).

res.writeHead - Escribe la primera línea de la respuesta HTTP:
el código de estado (200, 302, 404, 500) y las cabeceras (por ejemplo, Content-Type).
Siempre se llama antes de res.end().
res.end(data)- Finaliza la respuesta y la envía al navegador. Puede recibir el contenido
como string o Buffer. Una vez llamado, la respuesta se cierra.

Para esta tarea se eligió porque es la única opción posible para construir un servidor HTTP
en Node.js sin frameworks. Todo el enrutamiento, la lectura del cuerpo POST y las respuestas
pasan por los objetos req y res que expone este módulo.

Módulo fs/promises
fs (file system) -> permite interactuar con el sistema de archivos del servidor: leer archivos, escribir, verificar si existen. La variante fs/promises, tiene las mismas funciones pero devolviendo Promises, lo que nos permite utilizar async/await en lugar de los callbacks anidados de una API original.

En el código se encuentra de esta manera: 
import fs from "fs/promises";

const data = await fs.readFile("./public/noticias.txt", "utf-8"); -> lee todo el contenido de un string como UTF-8.

await fs.writeFile("./public/noticias.txt", JSON.stringify(noticias, null, 2)); -> Sobreescribir un archivo con nuevo contenido.

MÉTODOS UTILIZADOS: 
fs.readFile - Lee el contenido completo de un archivo. Si se le pasa
"utf-8" como segundo argumento, devuelve el contenido como string. Sin ese argumento,
devuelve un Buffer, útil para imágenes y otros archivos binarios. En la
aplicación se usa para leer noticias.txt (para mostrar el listado y el detalle) y para
leer los archivos estáticos.

fs.writeFile - Escribe o reemplaza completamente el contenido de un
archivo. 
Se utiliza al publicar una nueva noticia: se lee el array de noticias existente, se
agrega la nueva, y se sobreescribe el archivo con el array actualizado.
fs.stat(ruta)- Devuelve metadatos de un archivo o directorio
(tamaño, fecha de modificación, si es un archivo o carpeta). Se puede usar para verificar que
lo que se va a servir sea efectivamente un archivo y no un directorio.

El método fs.appendFile() - Permite agregar contenido al final de un archivo sin sobrescribirlo.
En esta aplicación se trabaja con datos estructurados en formato JSON, por lo que se opta por writeFile en lugar de appendFile, ya que permite mantener la integridad del contenido completo.


Clase URL del módulo url
Nos permite analizar (parsear) la URL completa que llega en cada petición HTTP y acceder a sus partes por separado: la ruta (pathname), los parámetros de consulta (searchParams), el dominio, etc.
 En el código se puede ver:
 import { URL } from "url";

// Dentro del handler del servidor:
const url = new URL(req.url)
const pathname = url.pathname;  -> "/noticia"
const id = url.searchParams.get("id"); -> "3"

MÉTODOS UTILIZADOS:
new URL- Constructor que crea el objeto URL y lo analiza. Separa automáticamente el pathname, los parámetros, el hash, etc.
url.pathname - Devuelve la ruta de la URL sin los parámetros de consulta. Por ejemplo,
de /noticia?id=3 extrae /noticia. Se usa para decidir qué ruta ejecutar en el enrutador.
url.searchParams.get("id")- Accede a los parámetros de consulta (la parte después del
?). .get("id") devuelve el valor del parámetro id como string. Se usa en la ruta
/noticia?id=N para identificar qué noticia mostrar.

Se utiliza esta clase ya que es la API moderna y estandar de node.js para parsear URLs.

MÓDULO PATH
Permite construir y manipular rutas de archivos del sistema operativo de forma segura.

El código se utiliza:
import path from "path";

const ruta = ./public${pathname}; ->// Construir la ruta al archivo estático que se pidió
 Se eligió para esta tarea ya que path se incluye como parte de buenas prácticas para proyectos node. Aunque en esta implementación se hace directamente con template strings. El método principal path.join() construye rutas concatenando segmentos y normalizando separadores, lo que evita errores difíciles de detectar en entornos Windows.

 PAQUETES DE NPM
 Paquete MIME
 Comando de instalación:
 npm install mime@3 (tuve complicaciones al instalar la última versión)
 versión mime@3.0.0

 La librería MIME resuelve a qué tipo de MIME corresponde el archivo dado a partir de su extensión. El tipo MIME es un identificador que le dice al navegador cómo debe interpretar lo que recibe. Porejemplo, si el servidor manda un archivo .css sin declarar que es text/css, el navegador lo ignora y los estilos no se aplican.

Método utilizado: mime.getType(path)
Firma del método: getType(path: string): string | null
Qué hace? Recibe el nombre o ruta de un archivo y devuelve su tipo MIME correspondiente.
Ejemplo: mime.getType("estilos.css") -> "text/css"

Dicho paquete se utiliza para determinar automáticamente el tipo de contenido de los archivos estáticos, evitando tener que definir manualmente un objeto de mapeo de extensiones. Esto mejora la escalabilidad y reduce errores.

Punto 3- EXPLICACIÓN DE LA IMPLEMENTACIÓN 

Bloque A- Servidor HTTP y routing
Creación del servidor:
http.createServer((req, res) => { ... })
Recibe una función que Node llama automáticamente cada vez que llega una petición al servidor. Esta función es asíncrona porque las operaciones de lectura/escritura de archivos dentro de ella son asíncronas y se esperan con await.  Si no se marcara async, el uso de await causaría un error.
El objeto req representa la petición entrante. Del mismo se extraen dos datos clave: 
req.url -> la URL que pidió el navegador
req.method -> el verbo HTTP utilizado ("GET", "POST")

Para analizar la URL de forma segura se usa new URL new URL(req.url, base) que la descompone en partes accesibles por nombre.

ROUTING (Enrutamiento)
El enrutamiento es la lógica que decide qué código ejecutar según la URL y el método recibido. En este servidor se implementa como una cadena de condicionales if.

if (req.method === "GET" && pathname === "/") -> página principal 
if (req.method === "GET" && pathname === "/formulario") -> formulario
if (req.method === "POST" && pathname === "/nueva") ->  crear noticia
if (req.method === "GET" && pathname === "/noticia") -> detalle 
if (req.method === "GET" && pathname.includes(".")) -> archivos estáticos
Si nada coincide -> 404

Cada bloque verifica dos condiciones a la vez: el método HTTP y la ruta. Esto es necesario porque la misma ruta podría tener comportamientos distintos según el método.
Todo el bloque principal esta dentro de un try/catch. Si ocurre cualquier error no esperado dentro del handler, el catch lo captura y responde con un código 500, evitando que el servidor se caiga completamente. 

Bloque B- Servidor de archivos estáticos con caché
El objeto caché -> implementamos este objeto vacío actúa como un almacen en memoria. Primero se verifica si está en caché, si está, se devuelve directamente (CACHE HIT), si no está, se lee del disco (CACHE MISS). Luego se guarda en caché para futuras solicitudes. 
Se determina con : mime.getType(ruta)
y se envía mediante el header : Content-Type
Esto permite que el navegador interprete correctamente el contenido.

Bloque C- Captura de datos de POST 
Cuando se envía el formulario el navegador hace una petición POST /nueva, pero los datos no llegan completos de una vez, si no en partes llamadas chunks. Por eso utilizamos: 
req.on("data", chunk => { ... }) (esto acumula datos)
y luego: req.on("end", () => { ... }) (indica que termino la transmisión)
Se parsea con : new URLSearchParams(body)
y para acceder a los campos:
params.get("titulo")
params.get("contenido")

Bloque D- Parámetros GET
Para URLs como: /noticia?id=3
se usa: url.searchParams.get("id")
Esto devuelve el ID, que se utiliza para buscar la noticia correspondiente dentro del archivo y mostrar su contenido dinámicamete.

Bloque E- Persistencia en archivo
Se utiliza un archivo .txt con formato JSON para almacenar noticias.
Lectura: fs.readFile(...) -> obtiene las noticias
Escritura: fs.writeFile(...) -> guarda el array actualizado

El flujo sería:
1- Leer archivo (fs.readFile)
2- Convertir a objeto (JSON.parse)
3- Agregar nueva noticia
4- Guardar nuevamente (JSON.stringify)
5- Guardar el archivo completo (fs.writeFile) 

fs.appendFile(): Si bien la consigna pide explicar el uso de fs.appendFile, en este proyecto como se mencionó en la actividad anterior, no fue utilizado. El método fs.appendFile permite agregar contenido al final de un archivo sin reescribirlo. Este enfoque es más adecuado para datos en formato de texto plano. En este proyecto, los datos se almacenan en formato JSON, por lo que agregar contenido con appendFile podría romper la estructura del archivo y generar errores al momento de parsearlo.
Utilizar JSON junto con fs.writeFile nos permite: 
-Mantener la integridad de los datos
-Trabajar con estructuras complejas (objetos y arreglos)
-Evitar inconsistencias en el archivo.

ENLACE AL REPOSITORIO

https://github.com/francotobar/servidor-noticias

ENLACE AL DIAGRAMA DE FLUJO EDITABLE
(además se incluye imagen PNG dentro de la carpeta doc-diagrama)

//www.plantuml.com/plantuml/png/jLRDJXin4BxlKunosaWeZIYz94908VnKXA0axTsi9ycektOwzWRes_00VGfUhDubXc2vvjHSOdl6Cv_d-yRUOsC5sxegitQGPOChHGK91eEy8Qbvc0sQ8NAl96DHvRUJwRmxpBBx5PK8-Mph1wAmjD7TB0COJB6WEs9W_5MZiP2xmPwR6RVHcMy56nGCtwVNaA-5NIbHuHuqQyNA6KNLE3fFMa0-HgkbXiD3k1ZDZxfWLwXSskS_RQeNdsbjHUFH-THvvm3jRt2DoA2qRKvcUlR1DYZytX6pvgF8jlOSPgsLH8Ol_RxVXAL1o6_qZfy_qBVPv6Rujdo12jajNyx7rz2KJqWzZ4NVtuck92sox7sYTXeUTQ6vgal1f3jnz2qr36z-lPMjody3S8PesZ3njfBnh2xivCus1mUIa0USUfyuATwSPYR9JeIX54lUzBKsXNY5qo89i3mqwe-3YR4jqOgoH9ycoNa2TR3de7yGx6dL4ixzGaXbGAObL0ZuO54PqYhihLq8Fv1fGKs92b6iC5AWqvFJon5SNhrhqSHH91g9Bz4WTxNe9eiHoARH56qqeB7FJuuo7G1AwoTmkz60QNRJHAGn9yIQ8Z8TRt265haY9HZ6L-CHv1LLs5kYdJ-kiIrbACvQi7JUg3o306bffl7vbO-xhfMQqiw_qCgoaAwzqbMDP_3JSEA77i3jP3QFFWsgneten4I-VVHA-YqOxhHyz2XU7x9YLQkV1d8fhEY-Miz9WKHmYzhP70vd2kwQhSszT3CCNpSFyQprsJm_bIIr2TemVL-crPwGNvopz3qvE5aoBdUkoLtRgLORP4iCOhinYyZFDsv-psJnd4hi_lThVugIc9OjClU10Fdd_dxtOvs5CQDwJJ_RkntGo198jIpx5eYBtuVo0_VNVcjbcR5wdHsxULsLVm40
