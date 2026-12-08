# æ TV · réplica nativa en GitHub Pages · #OSW

**Duplica la productora, no solo la película.** Esta ruta contiene el sintonizador, no un iframe del sintonizador de Hugging Face. Los canales individuales (emisiones, radio, aplicaciones y películas) conservan sus destinos públicos y requieren conexión.

- Origen: [CommandPrompt/ae · tv.html](https://huggingface.co/spaces/CommandPrompt/ae/blob/20109f2d47696bab574fc4373a68da98e118eb9a/tv.html) (MIT según la ficha original del Space).
- Parrilla: `canales.json`, 23 entradas en el snapshot `20109f2d47696bab574fc4373a68da98e118eb9a`. CH 20 = æ Advent. La portada del sitio no forma parte de esta réplica.
- Entrada: `index.html`; `?ch=20` sintoniza Advent. La URL sin parámetro también arranca en 20 en esta copia.
- Reutilización: lleva esta carpeta a tu propio repositorio de GitHub Pages o duplica el [Space original](https://huggingface.co/spaces/CommandPrompt/ae?duplicate=true). Conserva la procedencia y los créditos de los canales.

## Comprobar el ciclo

1. En tu copia, abre CH 20 y toma nota del programa que aparece.
2. En una rama o vista previa tuya, cambia solamente `que` en el canal 20 de `canales.json`. Guarda y recarga CH 20. Comprueba que el control, el enlace y el programa embebido siguen funcionando, y que solo tu guía refleja el cambio.
3. Comparte tu commit y una observación reproducible. Decide si corresponde proponerla arriba. La revisión y la publicación no son automáticas.

Verificar este recorrido demuestra **copiar → cambiar → observar**. Para demostrar aprendizaje entre réplicas hace falta que otra persona reciba y pruebe la mejora, no solo que exista el espejo.
