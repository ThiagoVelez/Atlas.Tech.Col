/**
 * Muestra el texto de la IA con un formato básico (párrafos, listas, **negrita**, `código`). Todo se
 * arma con elementos de React, así que cualquier HTML que devuelva el modelo se ve como texto y nunca
 * se interpreta. No usa dangerouslySetInnerHTML.
 */
import React from 'react';

const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;

/** allowedLinks: si se da, solo esas direcciones son enlaces; las demás quedan como texto. */
type Options = { allowedLinks?: string[] };

const renderInline = (text: string, keyPrefix: string, options: Options = {}): React.ReactNode[] => {
  const nodes: React.ReactNode[] = [];
  // Enlaces solo si son http(s): cualquier otro esquema (javascript:, data:…) queda como texto.
  // Cursiva: *texto* pegado a los asteriscos, para que "5 * 3" no cuente.
  const pattern = /\*\*([^*]+?)\*\*|`([^`]+?)`|\[([^\]]+?)\]\((https?:\/\/[^\s)]+)\)|\*([^\s*](?:[^*]*?[^\s*])?)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${match.index}`;
    if (match[1] !== undefined) nodes.push(<strong key={key}>{match[1]}</strong>);
    else if (match[2] !== undefined) nodes.push(<code key={key}>{match[2]}</code>);
    else if (match[5] !== undefined) nodes.push(<em key={key}>{match[5]}</em>);
    else if (options.allowedLinks && !options.allowedLinks.includes(match[4])) {
      // Con búsqueda, un enlace que no salió de las fuentes reales no se vuelve clicable.
      nodes.push(match[3]);
    } else {
      nodes.push(
        <a key={key} href={match[4]} target="_blank" rel="noopener noreferrer nofollow">
          {match[3]}
        </a>,
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
};

type Run = { kind: 'p' | 'ul' | 'ol' | 'h' | 'hr'; lines: string[] };

const toRuns = (block: string): Run[] => {
  const runs: Run[] = [];
  for (const line of block.split('\n')) {
    // Títulos y separadores van solos: nunca se unen con otras líneas.
    const heading = HEADING.exec(line);
    if (heading) {
      runs.push({ kind: 'h', lines: [heading[1]] });
      continue;
    }
    if (RULE.test(line)) {
      runs.push({ kind: 'hr', lines: [] });
      continue;
    }
    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    const kind: Run['kind'] = bullet ? 'ul' : numbered ? 'ol' : 'p';
    const content = bullet?.[1] ?? numbered?.[1] ?? line;
    const current = runs[runs.length - 1];
    if (current && current.kind === kind) current.lines.push(content);
    else runs.push({ kind, lines: [content] });
  }
  return runs;
};

/** Regla de Atlas Tech Col: nada de emojis. Si el modelo pone alguno, no se muestra (©, ® y ™ se conservan). */
const EMOJI = /(?:(?![©®™])\p{Extended_Pictographic}|\p{Regional_Indicator})[\u{FE0F}\u{200D}\u{20E3}\p{Emoji_Modifier}]*|[\u{FE0F}\u{200D}]/gu;
export const stripEmoji = (text: string) => text.replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ');

export const renderText = (text: string, options: Options = {}): React.ReactNode => {
  const blocks = stripEmoji(text).replace(/\r\n/g, '\n').split(/\n\s*\n/).filter((b) => b.trim());
  return blocks.flatMap((block, b) =>
    toRuns(block).map((run, r) => {
      const key = `${b}-${r}`;
      if (run.kind === 'hr') return <hr key={key} />;
      if (run.kind === 'h') return <h3 key={key}>{renderInline(run.lines[0], key, options)}</h3>;
      if (run.kind === 'p') {
        return (
          <p key={key}>
            {run.lines.map((line, i) => (
              <React.Fragment key={i}>
                {i > 0 && <br />}
                {renderInline(line, `${key}-${i}`, options)}
              </React.Fragment>
            ))}
          </p>
        );
      }
      const List = run.kind;
      return (
        <List key={key}>
          {run.lines.map((line, i) => (
            <li key={i}>{renderInline(line, `${key}-${i}`, options)}</li>
          ))}
        </List>
      );
    }),
  );
};
