import http from "http";
import fs from "fs/promises";
import { URL } from "url";
import path from "path";
import mime from "mime";


// cache
const cache = {};

// puerto
const PORT = 3000;

// helper para servir archivos estáticos
const servirArchivo = async (ruta, res) => {
  try {
    // SI ESTÁ EN CACHE -> usarlo
    if (cache[ruta]) {
      console.log("CACHE HIT:", ruta);

      res.writeHead(200, cache[ruta].headers);
      res.end(cache[ruta].data);
      return;
    }

    // Si NO esta en CACHE → leer archivo
    console.log("CACHE MISS:", ruta);

    const data = await fs.readFile(ruta);

    // aca utilizamos la libreria MIME (reemplazo por manual)
    const contentType = mime.getType(ruta) || "text/plain";

    const headers = { "Content-Type": contentType };

    // guardar en CACHE
    cache[ruta] = {
      data,
      headers
    };

    res.writeHead(200, headers);
    res.end(data);

    // mejoro los codigos de error
  } catch (error) {
  if (error.code === "ENOENT") {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Archivo no encontrado");
  } else {
    console.error("ERROR SERVIR ARCHIVO:", error);
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Error interno del servidor");
  }
}
};

//cREO SERVIDOR---------------
const server = http.createServer(async (req, res) => {
  console.log("REQUEST:", req.method, req.url);

  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    
 // HOME-------------
    if (req.method === "GET" && pathname === "/") {
      const data = await fs.readFile("./public/noticias.txt", "utf-8");
      const noticias = JSON.parse(data);

      let html = `
        <html>
        <head>
          <title>Noticias</title>
          <link rel="stylesheet" href="/estilos.css">
        </head>
        <body>
          <h1>Listado de noticias</h1>
          <a href="/formulario">Nueva noticia</a>
          <ul>
      `;

      noticias.forEach(n => {
        html += `
          <li>
            <a href="/noticia?id=${n.id}">
              ${n.titulo}
            </a>
          </li>
        `;
      });

      html += `
          </ul>
        </body>
        </html>
      `;

      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(html);
      return;
    }

    // FORMULARIO-------------
    if (req.method === "GET" && pathname === "/formulario") {
      await servirArchivo("./public/formulario.html", res);
      return;
    }

    // CREAR NOTICIA---------------
    if (req.method === "POST" && pathname === "/nueva") {

      let body = "";

      req.on("data", chunk => {
        body += chunk.toString();
      });

      req.on("end", async () => {
        try {
          const params = new URLSearchParams(body);

          const titulo = params.get("titulo");
          const contenido = params.get("contenido");

          const data = await fs.readFile("./public/noticias.txt", "utf-8");
          const noticias = JSON.parse(data);

          const nuevaNoticia = {
            id: noticias.length + 1,
            titulo,
            contenido
          };

          noticias.push(nuevaNoticia);

          await fs.writeFile(
            "./public/noticias.txt",
            JSON.stringify(noticias, null, 2)
          );

          // redirigir al home
          res.writeHead(302, { Location: "/" });
          res.end();

        } catch (error) {
          res.writeHead(500);
          res.end("Error al guardar la noticia");
        }
      });

      return;
    }

    // DETALLE--------------
    if (req.method === "GET" && pathname === "/noticia") {
      const id = url.searchParams.get("id");

      const data = await fs.readFile("./public/noticias.txt", "utf-8");
      const noticias = JSON.parse(data);

      const noticia = noticias.find(n => n.id == id);

      if (!noticia) {
        res.writeHead(404);
        res.end("Noticia no encontrada");
        return;
      }

      const html = `
        <html>
        <head>
          <link rel="stylesheet" href="/estilos.css">
        </head>
        <body>
          <h1>${noticia.titulo}</h1>
          <p>${noticia.contenido}</p>
          <a href="/">Volver</a>
        </body>
        </html>
      `;

      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(html);
      return;
    }

    // ARCHIVOS ESTÁTICOS---------

    if (req.method === "GET") {
  // si tiene extensión es archivo
  if (pathname.includes(".")) {
    const ruta = `./public${pathname}`;
    await servirArchivo(ruta, res);
    return;
  }
    }

    // 404-------------

   res.writeHead(404, { "Content-Type": "text/html" });
res.end(`
  <h1>404 - Página no encontrada </h1>
  <a href="/">Volver al inicio</a>
`);

  }  catch (error) {
  console.error("ERROR GLOBAL:", error);
  res.writeHead(500, { "Content-Type": "text/plain" });
  res.end("500 - Error interno del servidor");
}
});

server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});