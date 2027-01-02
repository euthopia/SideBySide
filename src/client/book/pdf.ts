/** A PDF that is one picture to a page. Just enough of the format for that, and nothing else. */

export interface PicturePage {
  readonly jpeg: Blob;
  /** In pixels. */
  readonly width: number;
  readonly height: number;
}

interface PdfOptions {
  readonly title: string;
  /** Of the paper, in millimetres. */
  readonly width: number;
  readonly height: number;
}

const points = (millimetres: number): string => ((millimetres * 72) / 25.4).toFixed(2);

/** Two bytes a character, which a PDF reads in any language. */
const textIn = (text: string): string =>
  `<FEFF${Array.from({ length: text.length }, (_, at) =>
    text.charCodeAt(at).toString(16).padStart(4, "0"),
  ).join("")}>`;

const CATALOG = 1;
const PAGE_LIST = 2;
const INFO = 3;
/** Each page is three objects: the page, what to draw, and the picture. */
const firstOf = (page: number): number => INFO + 1 + page * 3;

export async function pdfOf(pages: readonly PicturePage[], options: PdfOptions): Promise<Blob> {
  const size = `${points(options.width)} ${points(options.height)}`;
  const file = new PdfFile();
  file.add(`<< /Type /Catalog /Pages ${PAGE_LIST} 0 R >>`);
  const kids = pages.map((_, page) => `${firstOf(page)} 0 R`).join(" ");
  file.add(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
  file.add(`<< /Title ${textIn(options.title)} /Producer (Side by Side) >>`);
  for (const [index, { jpeg, width, height }] of pages.entries()) {
    const [drawing, picture] = [firstOf(index) + 1, firstOf(index) + 2];
    file.add(
      `<< /Type /Page /Parent ${PAGE_LIST} 0 R /MediaBox [0 0 ${size}] /Contents ${drawing} 0 R ` +
        `/Resources << /XObject << /Picture ${picture} 0 R >> >> >>`,
    );
    const draw = `q ${size.replace(" ", " 0 0 ")} 0 0 cm /Picture Do Q`;
    file.add(`<< /Length ${draw.length} >>`, new Blob([draw]));
    file.add(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>`,
      jpeg,
    );
  }
  return file.finish(`/Root ${CATALOG} 0 R /Info ${INFO} 0 R`);
}

/** Keeps count of where every object starts, because the end of the file has to say. */
class PdfFile {
  readonly #parts: Blob[] = [];
  readonly #offsets: number[] = [];
  #length = 0;

  constructor() {
    this.#write("%PDF-1.7\n");
  }

  add(dictionary: string, stream?: Blob): void {
    this.#offsets.push(this.#length);
    this.#write(`${this.#offsets.length} 0 obj\n${dictionary}\n`);
    if (stream) {
      this.#write("stream\n");
      this.#write(stream);
      this.#write("\nendstream\n");
    }
    this.#write("endobj\n");
  }

  finish(trailer: string): Blob {
    const start = this.#length;
    const size = this.#offsets.length + 1;
    const entries = this.#offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`);
    this.#write(`xref\n0 ${size}\n0000000000 65535 f \n${entries.join("")}`);
    this.#write(`trailer\n<< /Size ${size} ${trailer} >>\nstartxref\n${start}\n%%EOF\n`);
    return new Blob(this.#parts, { type: "application/pdf" });
  }

  #write(part: string | Blob): void {
    const bytes = typeof part === "string" ? new Blob([part]) : part;
    this.#parts.push(bytes);
    this.#length += bytes.size;
  }
}
