import { describe, expect, it } from 'vitest';
import { BASE_APPS, downloadUrl, withRelease } from '../../content/descargas';
import { parseLatestRelease } from '../../content/release';

const asset = (name: string, size = 1024 * 1024) => ({ name, size });
const release = (tag: string, assets: unknown[], extra = {}) => ({
  tag_name: tag,
  name: tag,
  draft: false,
  published_at: '2027-01-02T12:38:00Z',
  assets,
  ...extra,
});

const vitral = BASE_APPS.find((a) => a.id === 'vitral')!;
const coffee = BASE_APPS.find((a) => a.id === 'coffeeworks')!;

describe('último Release de cada app', () => {
  it('Vitral solo necesita el instalador de Windows', () => {
    const info = parseLatestRelease(
      [release('v0.9.7', [asset('latest.json'), asset('Vitral_0.9.7_x64-setup.exe.sig'), asset('Vitral_0.9.7_x64-setup.exe', 2 * 1024 * 1024)])],
      ['Windows'],
    );
    const app = withRelease(vitral, info);
    expect(app.version).toBe('0.9.7');
    expect(app.files).toHaveLength(1);
    expect(app.files[0].size).toBe('2.0 MB');
    expect(downloadUrl(app, app.files[0])).toBe(
      'https://github.com/ThiagoVelez/vitral/releases/download/v0.9.7/Vitral_0.9.7_x64-setup.exe',
    );
  });

  it('CoffeeWorks salta un Release al que le falta el paquete de Linux', () => {
    const info = parseLatestRelease(
      [
        release('v2.21.0', [asset('CoffeeWorks-Setup-2.21.0.exe')]),
        release('v2.20.1', [asset('CoffeeWorks-Setup-2.20.1.exe'), asset('coffeeworks_2.20.1_amd64.deb')], { name: 'v2.20.1 alpha' }),
      ],
      ['Windows', 'Linux'],
    );
    const app = withRelease(coffee, info);
    expect(app.version).toBe('2.20.1');
    expect(app.stage).toBe('Alpha');
    expect(app.files.map((f) => f.fileName)).toEqual(['CoffeeWorks-Setup-2.20.1.exe', 'coffeeworks_2.20.1_amd64.deb']);
  });

  it('sin Release conserva los datos escritos a mano', () => {
    expect(withRelease(vitral, null)).toBe(vitral);
    expect(parseLatestRelease({ message: 'rate limit' }, ['Windows'])).toBeNull();
  });
});
