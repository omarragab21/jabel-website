// Customer notes on the cart: one per product line ("no sugar coating", "gift wrap this one") and one
// for the whole order. The order API has no note field per item, so a line's note travels in that
// item's `description` (which already carries its chosen options), and the order note in `notes`.

import { linesOfItem } from '../order/orderOptions.js';

export const ITEM_NOTE_MAX = 200;
export const ORDER_NOTE_MAX = 500;

/** A note as it is kept: trimmed, inner runs of spaces kept, cut to the limit. */
export const cleanNote = (text, max = ITEM_NOTE_MAX) => String(text ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);

const NOTE_LABEL = { ar: 'ملاحظة', en: 'Note' };

/**
 * The text of one order item's `description`: its options, then the customer's note.
 * Several cart lines of one variant become one order item, so their notes are all kept.
 */
export const itemDescriptionWithNotes = (optionsText, notes = [], lang = 'ar') => {
  const unique = [...new Set(notes.map((note) => cleanNote(note)).filter(Boolean))];
  const options = String(optionsText ?? '').trim();
  if (!unique.length) return options;
  const noteText = `${NOTE_LABEL[lang === 'en' ? 'en' : 'ar']}: ${unique.join(' / ')}`;
  return options ? `${options} | ${noteText}` : noteText;
};

/** The order's `notes`: the customer's order note, then the delivery note of the address (when different). */
export const orderNotesText = (orderNote, deliveryNote) => {
  const order = cleanNote(orderNote, ORDER_NOTE_MAX);
  const delivery = String(deliveryNote ?? '').trim();
  if (!delivery || delivery === order) return order;
  return order ? `${order}\n${delivery}` : delivery;
};

/**
 * Order items with the notes of their cart lines (lines of one variant share an item) as `line_notes`.
 * `description` is left as it is: toSiteOrderPayload turns it into text and then appends the notes.
 */
export const attachLineNotes = (orderItems, cartLines = [], lang = 'ar') => orderItems.map((item) => {
  const notes = linesOfItem(item, cartLines)
    .map((line) => cleanNote(line.note))
    .filter(Boolean);
  return notes.length ? { ...item, line_notes: notes, notes_lang: lang } : item;
});
