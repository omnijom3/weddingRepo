import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789';
const CODE_LENGTH = 10;
const SIDES = ['rosie', 'joe', 'both'] as const;

export type Side = (typeof SIDES)[number];

export type GuestRow = {
  householdId: string;
  greetingName: string;
  side: Side;
  guests: string[];
  plusOneAllowed: boolean;
};

export function isPlusOneAllowed(cell: string | undefined): boolean {
  const value = (cell ?? '').trim().toLowerCase();
  return value !== '' && value !== 'false';
}

export type Invite = GuestRow & { householdCode: string };

export function newCode(): string {
  let code = '';
  for (const byte of randomBytes(CODE_LENGTH)) {
    code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}

export function parseGuestsCsv(text: string): GuestRow[] {
  const [header, ...lines] = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  const columns = header.split(',').map((column) => column.trim());
  const column = (name: string) => {
    const at = columns.indexOf(name);
    if (at === -1) throw new Error(`guests.csv is missing the "${name}" column`);
    return at;
  };
  const idAt = column('household_id');
  const greetingAt = column('greeting_name');
  const sideAt = column('side');
  const guestsAt = column('guests');
  const plusOneAt = columns.findIndex(
    (column) => column === 'has_plus_one' || column === 'has plus one',
  );

  return lines.map((line, row) => {
    const cells = line.split(',').map((cell) => cell.trim());
    const where = `Row ${row + 2}`;
    const householdId = cells[idAt];
    const greetingName = cells[greetingAt];
    const side = cells[sideAt];
    const guests = (cells[guestsAt] ?? '')
      .split(';')
      .map((name) => name.replace(/\s+/g, ' ').trim())
      .filter(Boolean);

    if (!householdId) throw new Error(`${where}: household_id is required`);
    if (!greetingName) throw new Error(`${where}: greeting_name is required`);
    if (!(SIDES as readonly string[]).includes(side)) {
      throw new Error(`${where}: side must be rosie, joe or both`);
    }
    if (guests.length === 0) throw new Error(`${where}: at least one guest is required`);

    const plusOneAllowed = plusOneAt !== -1 && isPlusOneAllowed(cells[plusOneAt]);

    return { householdId, greetingName, side: side as Side, guests, plusOneAllowed };
  });
}

export function assignCodes(
  rows: GuestRow[],
  existing: Record<string, string>,
  makeCode: () => string = newCode,
): { invites: Invite[]; codes: Record<string, string> } {
  const codes = { ...existing };
  const taken = new Set(Object.values(codes));

  const invites = rows.map((row) => {
    let code = codes[row.householdId];
    if (!code) {
      do {
        code = makeCode();
      } while (taken.has(code));
      taken.add(code);
      codes[row.householdId] = code;
    }
    return { ...row, householdCode: code };
  });

  return { invites, codes };
}

export function inviteUrl(baseUrl: string, code: string): string {
  return `${baseUrl.replace(/\/$/, '')}/i/${code}`;
}

export const INVITES_PER_PAGE = 15;

export function paginateInvites<T>(items: T[], perPage = INVITES_PER_PAGE): T[][] {
  if (perPage <= 0) throw new Error('perPage must be greater than zero');

  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }
  return pages;
}

export type QrSheetEntry = { householdId: string; svg: string };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderQrSheetsHtml(pages: QrSheetEntry[][]): string {
  const totalPages = pages.length;
  const sections = pages
    .map((page, pageIndex) => {
      const cells = page
        .map(
          (entry) => `
          <div class="cell">
            <div class="qr">${entry.svg}</div>
            <div class="label">${escapeHtml(entry.householdId)}</div>
          </div>`,
        )
        .join('');

      return `
      <section class="page">
        <div class="page-header">
          <span>Household QR codes</span>
          <span>Page ${pageIndex + 1} of ${totalPages}</span>
        </div>
        <div class="grid">${cells}
        </div>
      </section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Household QR codes</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #111;
      background: #eee;
    }
    .page {
      width: 190mm;
      height: 277mm;
      margin: 0 auto 10mm;
      padding: 0;
      background: #fff;
      display: flex;
      flex-direction: column;
      page-break-after: always;
      break-after: page;
    }
    .page:last-child { page-break-after: auto; break-after: auto; margin-bottom: 0; }
    .page-header {
      display: flex;
      justify-content: space-between;
      padding: 0 0 2mm;
      font-size: 9pt;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #555;
    }
    .grid {
      flex: 1;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(5, 1fr);
      gap: 3mm;
      min-height: 0;
    }
    .cell {
      border: 1px dashed #999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2mm;
      overflow: hidden;
      break-inside: avoid;
    }
    .qr {
      width: 100%;
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr svg {
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
      display: block;
    }
    .label {
      margin-top: 1.5mm;
      font-size: 10pt;
      font-weight: 600;
      text-align: center;
      word-break: break-word;
    }
    @media screen {
      body { padding: 10mm; }
      .page { padding: 10mm; box-shadow: 0 0 6px rgba(0, 0, 0, 0.18); }
    }
    @media print {
      body { background: #fff; padding: 0; }
      .page { margin: 0; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>${sections}
</body>
</html>
`;
}

async function main() {
  const baseUrl = 'https://rosieandjoewedding.com';
  if (!baseUrl) throw new Error('Set INVITE_BASE_URL, e.g. https://example.com');

  const fresh = process.argv.includes('--fresh');
  const root = resolve('.');
  const outDir = join(root, 'invites');
  const codesPath = join(outDir, 'codes.json');

  if (fresh && existsSync(codesPath)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    copyFileSync(codesPath, join(outDir, `codes.pre-fresh-${stamp}.json`));
  }

  const existing =
    !fresh && existsSync(codesPath)
      ? (JSON.parse(readFileSync(codesPath, 'utf8')) as Record<string, string>)
      : {};

  const rows = parseGuestsCsv(readFileSync(join(root, 'guests.csv'), 'utf8'));
  const { invites, codes } = assignCodes(rows, existing);

  const qrDir = join(outDir, 'qr');
  rmSync(qrDir, { recursive: true, force: true });
  mkdirSync(qrDir, { recursive: true });
  writeFileSync(codesPath, `${JSON.stringify(codes, null, 2)}\n`);

  const csv = ['household_id,greeting_name,side,household_code,url'];
  const qrOptions = { errorCorrectionLevel: 'Q' as const, margin: 6, width: 1024 };
  for (const invite of invites) {
    const url = inviteUrl(baseUrl, invite.householdCode);
    csv.push(
      [invite.householdId, `"${invite.greetingName}"`, invite.side, invite.householdCode, url].join(
        ',',
      ),
    );
    const qrPath = join(outDir, 'qr', invite.householdCode);
    await QRCode.toFile(`${qrPath}.png`, url, qrOptions);
    writeFileSync(`${qrPath}.svg`, await QRCode.toString(url, { ...qrOptions, type: 'svg' }));
  }
  writeFileSync(join(outDir, 'invites.csv'), `${csv.join('\n')}\n`);

  const sheetEntries = await Promise.all(
    [...invites]
      .sort((a, b) => a.householdId.localeCompare(b.householdId))
      .map(async (invite) => {
        const svg = await QRCode.toString(inviteUrl(baseUrl, invite.householdCode), {
          errorCorrectionLevel: 'Q' as const,
          margin: 2,
          type: 'svg',
        });
        return {
          householdId: invite.householdId,
          svg: svg.replace(/<\?xml[^>]*\?>/g, '').trim(),
        };
      }),
  );
  const pages = paginateInvites(sheetEntries);
  writeFileSync(join(outDir, 'qr-sheets.html'), renderQrSheetsHtml(pages));

  console.log(`Wrote ${invites.length} invites to ${outDir}`);
  console.log(`Wrote ${pages.length} QR sheet pages to ${join(outDir, 'qr-sheets.html')}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
