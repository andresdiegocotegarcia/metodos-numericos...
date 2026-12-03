# Numérika Lab

Laboratorio web en español para resolver ejercicios de métodos numéricos y cálculo.

## Uso local

Con Node.js o Python instalado, abre esta carpeta. Con Python ejecuta:

```powershell
python -m http.server 8173 --directory dist
```

Abre http://localhost:8173. La lectura de PDF digital descarga el lector PDF.js desde jsDelivr. TXT, Markdown, DOCX y los cálculos se procesan en el navegador. El lector reconoce documentos de Word guardados con extensión .pdf por su estructura interna. Los escaneos requieren OCR previo y las fórmulas que no se extraigan bien se pueden escribir en el formulario.

Carga un documento. Si el lector identifica un m?todo compatible y sus datos, el resultado aparece autom?ticamente. Para guías reconocidas o con secciones numeradas como «Ejercicio 1» y «Ejercicio 2», se muestra una lista de cálculos y el informe incluye todas las secciones. Si faltan datos, completa los campos pendientes y pulsa **Resolver ejercicio**. Tambi?n puedes escribir el enunciado, probar el ejemplo de bisecci?n o descargar la tabla de c?lculo.

## Asistente

El tutor local explica los métodos y los resultados sin credenciales. Para usar un modelo generativo abre **Ajustes** e introduce la URL compatible con Chat Completions, el modelo y, cuando aplique, la clave. El endpoint debe aceptar peticiones desde el origen del sitio (CORS). Para conectar OpenAI desde una aplicación de uso compartido, usa un endpoint intermediario propio que autentique a los usuarios y guarde la clave en el servidor. El navegador envía el contexto al pulsar **Interpretar enunciado** o enviar una pregunta al agente. Los ejercicios compatibles se procesan con el motor de cálculo. Para preguntas generales u otros métodos, el asistente puede explicar una solución o pedir los datos faltantes.

## Motor

Bisección, Newton-Raphson con derivada aproximada, secante, trapecio compuesto, Simpson 1/3, diferencias progresivas y regresivas, f?rmulas centrales y unilaterales de tres y cinco puntos con funci?n o tabla, Romberg, cuadratura de Gauss-Legendre, interpolación de Lagrange, eliminación de Gauss con pivoteo parcial, Euler y Runge-Kutta de orden 4. Las expresiones usan x, y para ecuaciones diferenciales, ^, constantes pi y e, y funciones como sin(x), ln(x) o exp(x).

## Métodos por incorporar

- Diferenciación de segundo orden y fórmulas para tablas con espaciado irregular. Complementan la primera derivada sobre una malla uniforme.
- Regla del punto medio e integración adaptativa con tolerancia controlada. Complementan las reglas de integración con número de subintervalos o nodos fijado.
- Heun y punto medio para ecuaciones diferenciales. Permiten comparar métodos de segundo orden con Euler y Runge–Kutta 4.
- Jacobi y Gauss–Seidel para sistemas lineales iterativos, y splines cúbicos para interpolación por tramos. Amplían la cobertura de sistemas e interpolación más allá de esta guía.
