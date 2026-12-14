'use client';

import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Membersihkan sintaks markdown sederhana untuk cuplikan ringkas di kartu (line-clamp)
 * agar tidak menampilkan simbol mentah seperti ** atau ###.
 */
export function stripNarrativeFormatting(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-•*]\s+/gm, '• ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Merender format inline (**bold**, __underline__, *italic*) secara aman sebagai ReactNode (tanpa dangerouslySetInnerHTML).
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900 dark:text-white">
          {renderInlineTokens(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith('__') && part.endsWith('__') && part.length > 4) {
      return (
        <u key={idx} className="underline decoration-[#B09582] underline-offset-2">
          {renderInlineTokens(part.slice(2, -2))}
        </u>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {renderInlineTokens(part.slice(1, -1))}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

type NarrativeBlock =
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'p'; text: string };

function parseNarrativeBlocks(raw: string): NarrativeBlock[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: NarrativeBlock[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^#{1,3}\s+/.test(line)) {
      blocks.push({ type: 'heading', text: line.replace(/^#{1,3}\s+/, '') });
      continue;
    }

    if (/^>\s?/.test(line)) {
      blocks.push({ type: 'quote', text: line.replace(/^>\s?/, '') });
      continue;
    }

    if (/^([-•*])\s+/.test(line)) {
      const itemText = line.replace(/^([-•*])\s+/, '');
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'ul') {
        prev.items.push(itemText);
      } else {
        blocks.push({ type: 'ul', items: [itemText] });
      }
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      const itemText = line.replace(/^\d+[.)]\s+/, '');
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'ol') {
        prev.items.push(itemText);
      } else {
        blocks.push({ type: 'ol', items: [itemText] });
      }
      continue;
    }

    blocks.push({ type: 'p', text: line });
  }

  return blocks;
}

/**
 * Merender narasi potensi desa dengan rata kiri-kanan (text-justify) dan dukungan
 * bold, miring, garis bawah, sub-judul, poin dot (bullet), poin angka, serta kutipan.
 */
export function FormattedNarrative({
  content,
  className,
}: {
  content?: string;
  className?: string;
}) {
  if (!content || !content.trim()) return null;

  const blocks = parseNarrativeBlocks(content);

  return (
    <div
      className={cn(
        'text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed space-y-3 font-medium',
        className
      )}
    >
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={idx}
              className="text-sm sm:text-base font-display font-semibold text-slate-900 dark:text-white pt-1.5 tracking-tight"
            >
              {renderInlineTokens(block.text)}
            </h4>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className="border-l-4 border-[#B09582] bg-[#B09582]/10 rounded-r-xl px-3.5 py-2.5 italic text-slate-700 dark:text-slate-200 text-justify"
            >
              {renderInlineTokens(block.text)}
            </blockquote>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5 text-justify marker:text-[#3F624D]">
              {block.items.map((item, i) => (
                <li key={i} className="pl-0.5">
                  {renderInlineTokens(item)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1.5 text-justify marker:font-bold marker:text-[#3F624D]">
              {block.items.map((item, i) => (
                <li key={i} className="pl-0.5">
                  {renderInlineTokens(item)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="text-justify">
            {renderInlineTokens(block.text)}
          </p>
        );
      })}
    </div>
  );
}
