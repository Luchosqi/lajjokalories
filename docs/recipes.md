# Edición de comidas y recetas

Aplicar `migrations/007-recipes.sql` después de crear la tabla `"user"`. Al borrar una cuenta, PostgreSQL elimina sus recetas en cascada.

Cada operación usa la sesión para determinar el titular. Las escrituras exigen un encabezado `Origin` que coincida con el origen de `BETTER_AUTH_URL`. Enviar cuerpos como `application/json`. Las respuestas incluyen `Cache-Control: private, no-store`.

## Editar una comida

`PATCH /api/meals?id=<uuid>` recibe todos los campos de una comida salvo su identificador (máximo 8 KiB).

```json
{
  "name": "Desayuno",
  "date": "2026-01-02",
  "time": "08:30",
  "kcal": 145.5,
  "protein": 5.5,
  "carbs": 18.5,
  "fat": 3
}
```

Devuelve 200 con la comida actualizada y su mismo `id`. Se puede cambiar el día y la hora.

## Reutilizar una receta

`POST /api/recipes` acepta hasta 128 KiB. Cada ingrediente aporta los nutrientes de la cantidad usada en la receta completa. Las proteínas, los carbohidratos y las grasas se expresan en gramos.

```json
{
  "name": "Desayuno",
  "servings": 2,
  "ingredients": [
    { "name": "Avena", "kcal": 200, "protein": 6, "carbs": 30, "fat": 4 },
    { "name": "Leche", "kcal": 91, "protein": 5, "carbs": 7, "fat": 2 }
  ]
}
```

Devuelve 201 con esos campos, un `id` UUID y `perServing`. El servidor suma cada nutriente y divide por el número de porciones sin redondear. En este ejemplo se obtiene `{"kcal":145.5,"protein":5.5,"carbs":18.5,"fat":3}`. Para registrar una porción, usar el nombre y esos cuatro valores con fecha y hora en `POST /api/meals`.

- `GET /api/recipes` devuelve 200 con un arreglo de recetas del titular en el formato de respuesta del POST, ordenadas por nombre e identificador. Conserva el orden de los ingredientes.
- `DELETE /api/recipes?id=<uuid>` devuelve 200 con `{"deleted":true}`. Las comidas registradas se conservan.

## Validación y errores

Los nombres deben tener entre 1 y 200 caracteres tras recortar espacios. Los nutrientes deben ser números finitos no negativos. Se admiten entre 1 y 100 ingredientes y un número entero de porciones entre 1 y 2147483647. Se rechazan los campos adicionales.

| Estado | Motivo                                          |
| ------ | ----------------------------------------------- |
| 400    | JSON, campos o UUID inválidos                   |
| 401    | Falta la sesión                                 |
| 403    | Origen ausente o incorrecto en una escritura    |
| 404    | El registro no existe o pertenece a otra cuenta |
| 413    | Cuerpo demasiado grande                         |
| 415    | Tipo de contenido incorrecto                    |
