import { describe, expect, it } from 'vitest';
import {
  assignCodes,
  inviteUrl,
  paginateInvites,
  parseGuestsCsv,
  renderQrSheetsHtml,
} from './generate-invites';

describe('parseGuestsCsv', () => {
  it('reads households and splits guests on semicolons', () => {
    const rows = parseGuestsCsv(
      'household_id,greeting_name,side,guests\nsmith,The Smith Family,both,Anna Smith;Ben Smith\n',
    );

    expect(rows).toEqual([
      {
        householdId: 'smith',
        greetingName: 'The Smith Family',
        side: 'both',
        guests: ['Anna Smith', 'Ben Smith'],
        plusOneAllowed: false,
      },
    ]);
  });

  it('tidies stray whitespace around and inside guest names', () => {
    const rows = parseGuestsCsv(
      'household_id,greeting_name,side,guests\nsmith,The Smith Family,both,  Anna   Smith ; Ben Smith;\tChloe Smith  ;\n',
    );

    expect(rows[0].guests).toEqual(['Anna Smith', 'Ben Smith', 'Chloe Smith']);
  });

  it('enables a plus one for any value other than empty or false', () => {
    const rows = parseGuestsCsv(
      'household_id,greeting_name,side,guests,has_plus_one\n' +
        'a,A,both,Anna,yes\n' +
        'b,B,both,Ben,TRUE\n' +
        'c,C,both,Chloe,false\n' +
        'd,D,both,Dan,\n' +
        'e,E,both,Eve,FALSE\n',
    );

    expect(rows.map((row) => row.plusOneAllowed)).toEqual([true, true, false, false, false]);
  });

  it('treats a missing has_plus_one column as no plus one', () => {
    const rows = parseGuestsCsv('household_id,greeting_name,side,guests\na,A,both,Anna\n');

    expect(rows[0].plusOneAllowed).toBe(false);
  });

  it('rejects an unknown side', () => {
    expect(() =>
      parseGuestsCsv('household_id,greeting_name,side,guests\nx,Name,groom,Pat\n'),
    ).toThrow(/side must be/);
  });
});

describe('assignCodes', () => {
  const rows = [
    { householdId: 'a', greetingName: 'A', side: 'both' as const, guests: ['Pat'] },
    { householdId: 'b', greetingName: 'B', side: 'joe' as const, guests: ['Sam'] },
  ];

  it('keeps existing codes so re-runs never change a printed invite', () => {
    const existing = { a: 'code1', b: 'code2' };
    const result = assignCodes(rows, existing, () => {
      throw new Error('should not generate a new code');
    });

    expect(result.invites.map((i) => i.householdCode)).toEqual(['code1', 'code2']);
    expect(result.codes).toEqual(existing);
  });

  it('gives each household a unique code', () => {
    const codes = ['same', 'same', 'other'];
    const { invites } = assignCodes(rows, {}, () => codes.shift() ?? 'fallback');

    expect(new Set(invites.map((i) => i.householdCode)).size).toBe(2);
  });
});

describe('inviteUrl', () => {
  it('joins the base URL and code without doubling slashes', () => {
    expect(inviteUrl('https://example.com/', 'abc')).toBe('https://example.com/i/abc');
  });
});

describe('paginateInvites', () => {
  it('puts at most 15 codes on each sheet page', () => {
    const items = Array.from({ length: 31 }, (_, index) => index);

    expect(paginateInvites(items).map((page) => page.length)).toEqual([15, 15, 1]);
  });

  it('allows a custom page size', () => {
    expect(paginateInvites([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});

describe('renderQrSheetsHtml', () => {
  it('renders a labelled cell for each code and separates pages', () => {
    const html = renderQrSheetsHtml([
      [
        { householdId: 'smith-01', svg: '<svg data-test="one"></svg>' },
        { householdId: 'doe-01', svg: '<svg data-test="two"></svg>' },
      ],
      [{ householdId: 'kelly-01', svg: '<svg data-test="three"></svg>' }],
    ]);

    expect(html.match(/<section class="page">/g)).toHaveLength(2);
    expect(html).toContain('<div class="label">smith-01</div>');
    expect(html).toContain('<div class="label">doe-01</div>');
    expect(html).toContain('<div class="label">kelly-01</div>');
    expect(html).toContain('Page 1 of 2');
    expect(html).toContain('Page 2 of 2');
  });

  it('escapes household IDs before placing them in the sheet', () => {
    const html = renderQrSheetsHtml([[{ householdId: 'a<b>&"', svg: '<svg></svg>' }]]);

    expect(html).toContain('<div class="label">a&lt;b&gt;&amp;&quot;</div>');
  });
});
