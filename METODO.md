# Método de aprendizaje de las tablas

Base en la que se apoya Tablas Turbo (investigado en diciembre de 2026). La mayoría de los estudios son con niños; casi no hay investigación sobre tablas en adultos, que son el público del juego.

## Principios

1. **Recuperación activa.** Escribir la respuesta de memoria supera a releer o recitar. Fuente: [Hechinger Report](https://hechingerreport.org/?p=96854) (alumnos de 2.º de primaria).
2. **Práctica espaciada.** Repasar en días distintos retiene más que concentrar la práctica. Principio general de memoria: [Nature Reviews Psychology, 2022](https://www.nature.com/articles/s44159-022-00089-1).
3. **Adultos.** Un estudio de laboratorio de 2022 sobre hechos numéricos (no tablas en concreto) encontró mejoras con tres sesiones cortas de recuperación en días distintos: [PMC9385657](https://pmc.ncbi.nlm.nih.gov/articles/PMC9385657).
4. **Estrategias además de memoria.** Usar el 10 como referencia y las propiedades (7×8 = 8×7): revisión de McNeil, Jordan, Viegut y Ansari (2025), [resumen de APS](https://www.psychologicalscience.org/news/2025-april-pspi-math.html).
5. **Cronómetro después de acertar**, y sesiones cortas (2–10 min) y frecuentes: [EdWeek, 2026](https://www.edweek.org/teaching-learning/4-research-backed-tips-for-mastering-math-facts/2026/01).

Estas fuentes se revisaron a partir de resúmenes de búsqueda, no leyendo los artículos completos.

## Cómo se aplica

| Principio | En el juego |
|---|---|
| Recuperación activa | Se escribe la respuesta; no hay opciones múltiples. |
| Espaciado | Cajas de 10 min, 1, 3, 7, 14 y 30 días. Solo se sube de caja cuando el repaso tocaba. Un error vuelve a la caja 0. |
| Estrategias | Explicación paso a paso para cada operación del 1×1 al 20×20. |
| Cronómetro | En las rondas de preguntas no hay reloj a la vista. "Dominada" exige 3 aciertos seguidos y rápidos (menos de 1,5 s; 3,5 s si hay un factor mayor que 12). |
| Orden | Bloques: fáciles → con truco → medias → 11 y 12 → 13 a 20. |

Los intervalos, los límites de tiempo y el orden de los bloques son decisiones de diseño, no valores sacados de los estudios. Conviene ajustarlos probando con usuarios.

## Estructura

- `index.html`: pantallas. `css/styles.css`: estilos.
- `js/logic.js`: reglas (hechos, bloques, repaso, migración). `js/tricks.js`: explicaciones. `js/app.js`: interfaz.
- `tests/tests.html`: abrirlo en el navegador ejecuta las pruebas.
