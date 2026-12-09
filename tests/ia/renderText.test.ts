import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { renderText } from '../../utils/ia/renderText';

const html = (text: string) => renderToStaticMarkup(createElement(Fragment, null, renderText(text)));

describe('renderText', () => {
  test('con allowedLinks, solo enlaza las direcciones de esa lista', () => {
    const text = 'Mira [la fuente](https://ok.example/a) y [esto](https://evil.example/b).';
    const out = renderToStaticMarkup(createElement(Fragment, null, renderText(text, { allowedLinks: ['https://ok.example/a'] })));
    expect(out).toContain('href="https://ok.example/a"');
    expect(out).not.toContain('evil.example');
    expect(out).toContain('esto');
  });

  test('negritas', () => {
    expect(html('Hola **mundo**')).toBe('<p>Hola <strong>mundo</strong></p>');
  });

  test('listas con viñetas', () => {
    expect(html('- uno\n- dos')).toBe('<ul><li>uno</li><li>dos</li></ul>');
  });

  test('listas numeradas', () => {
    expect(html('1. uno\n2. dos')).toBe('<ol><li>uno</li><li>dos</li></ol>');
  });

  test('código en línea', () => {
    expect(html('usa `npm test`')).toBe('<p>usa <code>npm test</code></p>');
  });

  test('saltos de línea y párrafos', () => {
    expect(html('a\nb\n\nc')).toBe('<p>a<br/>b</p><p>c</p>');
  });

  test('el HTML del modelo se muestra como texto, nunca se interpreta', () => {
    expect(html('<script>alert(1)</script>')).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
    expect(html('**<img src=x onerror=alert(1)>**')).toBe('<p><strong>&lt;img src=x onerror=alert(1)&gt;</strong></p>');
  });

  test('negrita sin cerrar queda como texto', () => {
    expect(html('hola **mundo')).toBe('<p>hola **mundo</p>');
  });
});

describe('renderText: títulos y separadores', () => {
  test('### se muestra como título', () => {
    expect(html('### Paso 1')).toBe('<h3>Paso 1</h3>');
  });

  test('cualquier nivel de # se muestra como título, con formato dentro', () => {
    expect(html('# **Guía**')).toBe('<h3><strong>Guía</strong></h3>');
  });

  test('--- se muestra como separador', () => {
    expect(html('Hola\n\n---\n\nChao')).toBe('<p>Hola</p><hr/><p>Chao</p>');
  });
});

describe('renderText: enlaces', () => {
  test('[texto](https://…) se vuelve un enlace que abre aparte', () => {
    expect(html('Escribe en [contacto](https://atlastechcol.com/contacto).')).toBe(
      '<p>Escribe en <a href="https://atlastechcol.com/contacto" target="_blank" rel="noopener noreferrer nofollow">contacto</a>.</p>',
    );
  });

  test('un enlace que no es http(s) queda como texto', () => {
    expect(html('[clic](javascript:alert(1))')).toBe('<p>[clic](javascript:alert(1))</p>');
  });
});

describe('renderText: cursivas', () => {
  test('*texto* se muestra en cursiva sin los asteriscos', () => {
    expect(html('Usa *Experiencia laboral* y **Formación**.')).toBe('<p>Usa <em>Experiencia laboral</em> y <strong>Formación</strong>.</p>');
  });

  test('un asterisco suelto queda como texto', () => {
    expect(html('5 * 3 = 15')).toBe('<p>5 * 3 = 15</p>');
  });
});

import { stripEmoji } from '../../utils/ia/renderText';

describe('stripEmoji', () => {
  test('quita emojis y deja el texto, símbolos y acentos', () => {
    expect(stripEmoji('Listo 🚀 ya está ✅ — ¡éxito! 👍🏽')).toBe('Listo ya está — ¡éxito! ');
    expect(stripEmoji('Atlas® y ™ y © → ✓')).toBe('Atlas® y ™ y © → ✓');
    expect(stripEmoji('Banderas 🇨🇴 y 👨‍👩‍👧 familia')).toBe('Banderas y familia');
  });
});
