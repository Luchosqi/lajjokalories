import { SaxesParser } from "saxes";
import { z } from "zod";

type Weight = { date: string; kg: number };
type Add = (timestamp: string, value: string, unit: string) => void;
const MiB = 1024 * 1024;
const maxXml = 512 * MiB;
const maxRecord = 64 * 1024;
const civil = z.iso.date();

function check(ok: unknown): asserts ok {
  if (!ok)
    throw new Error("Formato inválido o límite de importación excedido.");
}

function apple(add: Add) {
  const parser = new SaxesParser();
  let depth = 0,
    last = 0;
  function boundary() {
    check(parser.position - last <= maxRecord);
    last = parser.position;
  }
  // Apple includes an inline DTD. Saxes does not load or expand its declarations.
  parser.on("doctype", (dtd) => {
    check(!/<!ENTITY\b|\b(?:SYSTEM|PUBLIC)\b/.test(dtd));
    boundary();
  });
  parser.on("opentag", ({ name, attributes: a }) => {
    boundary();
    check(++depth <= 64 && (depth !== 1 || name === "HealthData"));
    if (name === "Record" && a.type === "HKQuantityTypeIdentifierBodyMass") {
      add(a.startDate, a.value, a.unit);
    }
  });
  parser.on("closetag", () => {
    boundary();
    depth--;
  });
  return (text: string, end = false) => {
    parser.write(text);
    check(parser.position - last <= maxRecord);
    if (end) parser.close();
  };
}

// One physical line per measurement. Support quoted cells and doubled quotes.
function cells(line: string, separator: string) {
  const fields: string[] = [];
  let i = 0;
  while (true) {
    let value = "";
    if (line[i] === '"') {
      i++;
      while (true) {
        const quote = line.indexOf('"', i);
        check(quote >= 0);
        value += line.slice(i, quote);
        i = quote + 1;
        if (line[i] !== '"') break;
        value += '"';
        i++;
      }
      check(i === line.length || line[i] === separator);
    } else {
      const start = i;
      while (i < line.length && line[i] !== separator) i++;
      value = line.slice(start, i);
      check(!value.includes('"'));
    }
    fields.push(value.trim());
    check(fields.length <= 128);
    if (i === line.length) return fields;
    i++;
  }
}

function csv(add: Add) {
  let pending = "",
    separator = "",
    width = 0,
    date = -1,
    weight = -1,
    unit = -1,
    fallback = "kg";
  function row(line: string) {
    check(line.length <= maxRecord);
    if (!line.trim()) return;
    if (!separator) {
      separator = line.includes(";") ? ";" : line.includes("\t") ? "\t" : ",";
      const header = cells(line, separator).map((s) =>
        s.toLowerCase().replace(/[ ()_\[\]]/g, ""),
      );
      width = header.length;
      date = header.findIndex((s) =>
        ["date", "fecha", "startdate", "timestamp", "datetime"].includes(s),
      );
      unit = header.findIndex((s) => ["unit", "unidad"].includes(s));
      weight = header.findIndex(
        (s) => /^(weight|peso|bodymass)?(kg|lbs?)?$/.test(s) && s !== "",
      );
      check(date >= 0 && weight >= 0);
      if (/lbs?$/.test(header[weight])) fallback = "lb";
      return;
    }
    const fields = cells(line, separator);
    check(fields.length === width);
    add(fields[date], fields[weight], unit < 0 ? fallback : fields[unit]);
  }
  return (text: string, end = false) => {
    const lines = (pending + text).split(/\r\n?|\n/);
    pending = lines.pop()!;
    for (const line of lines) row(line);
    check(pending.length <= maxRecord);
    if (end) {
      row(pending);
      check(width > 0);
    }
  };
}

async function extract(file: File, output: WritableStream<Uint8Array>) {
  const { BlobReader, ZipReader } = await import("@zip.js/zip.js");
  class LimitedReader extends BlobReader {
    override readUint8Array(offset: number, length: number) {
      check(length <= 8 * MiB);
      return super.readUint8Array(offset, length);
    }
  }
  const zip = new ZipReader(new LimitedReader(file), { useWebWorkers: false });
  try {
    let count = 0;
    let target: import("@zip.js/zip.js").FileEntry | undefined;
    for await (const entry of zip.getEntriesGenerator()) {
      check(++count <= 10000);
      if (entry.directory || !/(^|\/)export(ar)?\.xml$/i.test(entry.filename))
        continue;
      check(!target && !entry.encrypted && entry.uncompressedSize <= maxXml);
      target = entry;
    }
    check(target);
    await target.getData(output, { checkSignature: true });
  } finally {
    await zip.close();
  }
}

export async function parseWeights(file: File): Promise<Weight[]> {
  const rows: Weight[] = [];
  const ext = file.name.split(".").pop()?.toLowerCase();
  const limit = ext === "csv" ? 16 * MiB : maxXml;
  check(ext === "csv" || ext === "xml" || ext === "zip");
  check(file.size > 0 && file.size <= (ext === "zip" ? 128 * MiB : limit));
  const add: Add = (timestamp, value, unit) => {
    check(rows.length < 50000 && timestamp && value && unit);
    const match =
      /^(\d{4}-\d{2}-\d{2})(?:[ T](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?: ?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d))?)?$/.exec(
        timestamp,
      );
    check(
      match &&
        !match[1].startsWith("0000") &&
        civil.safeParse(match[1]).success,
    );
    check(/^\d+(?:[.,]\d+)?$/.test(value) && /^(kg|lbs?)$/i.test(unit));
    const n = Number(value.replace(",", "."));
    const kg =
      unit.toLowerCase() === "kg"
        ? n
        : Number((n * 0.45359237).toPrecision(15));
    check(Number.isFinite(kg) && kg > 0);
    rows.push({ date: match[1], kg });
  };
  const consume = ext === "csv" ? csv(add) : apple(add);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  const sink = new WritableStream<Uint8Array>({
    write(bytes) {
      size += bytes.byteLength;
      check(size <= limit);
      for (let i = 0; i < bytes.length; i += 16384)
        consume(decoder.decode(bytes.subarray(i, i + 16384), { stream: true }));
    },
  });
  try {
    if (ext === "zip") await extract(file, sink);
    else await file.stream().pipeTo(sink);
    consume(decoder.decode(), true);
    return rows;
  } catch {
    throw new Error("Archivo inválido, dañado o demasiado grande.");
  }
}
