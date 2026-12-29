import assert from "node:assert/strict";
import test from "node:test";
import { BlobWriter, TextReader, ZipWriter } from "@zip.js/zip.js";
import { parseWeights } from "../src/domain/imports";

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE HealthData [<!ELEMENT HealthData ANY>]>
<HealthData locale="es_CL">
${'<Record type="HKQuantityTypeIdentifierStepCount" value="1000"/>'.repeat(3000)}
<Record sourceName="Báscula &amp; reloj" type="HKQuantityTypeIdentifierBodyMass"
 startDate="2024-02-29 23:55:00 -0300" value="150" unit="lb"><MetadataEntry key="x"/></Record>
<Record unit="kg" value="70.5" startDate="2024-03-01 00:01:00 +1200" type="HKQuantityTypeIdentifierBodyMass"/>
</HealthData>`;
const expected = [
  { date: "2024-02-29", kg: 68.0388555 },
  { date: "2024-03-01", kg: 70.5 },
];
async function zip(files: Record<string, string>) {
  const writer = new ZipWriter(new BlobWriter(), { useWebWorkers: false });
  for (const [path, text] of Object.entries(files))
    await writer.add(path, new TextReader(text));
  return new File([await writer.close()], "Salud.zip");
}
test("CSV con BOM, comillas, unidades, decimales y fechas locales", async () => {
  const csv =
    '\uFEFFFecha;Peso;Unidad;Nota\r\n2024-02-29T23:55:00-03:00;150;lbs;"a;""b"""\r\n2024-03-01;"70,5";kg;';
  assert.deepEqual(await parseWeights(new File([csv], "pesos.CSV")), expected);
  assert.deepEqual(
    await parseWeights(new File(["date,Weight (lb)\n2024-02-29,150"], "x.csv")),
    expected.slice(0, 1),
  );
});
test("XML y ZIP por bloques, sin leer el archivo entero ni mezclar otras métricas", async () => {
  class StreamOnly extends File {
    override async text(): Promise<string> {
      throw Error();
    }
    override async arrayBuffer(): Promise<ArrayBuffer> {
      throw Error();
    }
  }
  assert.deepEqual(
    await parseWeights(new StreamOnly([xml], "export.xml")),
    expected,
  );
  assert.deepEqual(
    await parseWeights(
      await zip({
        "apple_health_export/export.xml": xml,
        "export_cda.xml": "invalid",
        "routes/1.gpx": "invalid",
      }),
    ),
    expected,
  );
});
test("rechaza archivos ambiguos, inválidos o fuera de límites sin resultados parciales", async () => {
  for (const file of [
    await zip({ "other.xml": xml }),
    await zip({ "export.xml": xml, "nested/export.xml": xml }),
    new File(["xxx"], "x.zip"),
    new File([xml.slice(0, -2)], "x.xml"),
    new File(
      ['<!DOCTYPE HealthData [<!ENTITY x SYSTEM "file:///x">]><HealthData/>'],
      "x.xml",
    ),
    new File(
      ["<HealthData>", "<x>".repeat(65), "</x>".repeat(65), "</HealthData>"],
      "x.xml",
    ),
    new File(["date,kg\n", "2024-01-01,70\n".repeat(50001)], "x.csv"),
    new File(["date,kg\n", "1".repeat(65537)], "x.csv"),
    ...[
      "2025-02-29,1,kg",
      "2024-02-29,0,kg",
      "2024-02-29,10,oz",
      "2024-02-29,1e4,kg",
    ].map((row) => new File(["date,weight,unit\n", row], "x.csv")),
  ])
    await assert.rejects(parseWeights(file));
});
