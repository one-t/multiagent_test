/**
 * What each built-in reader adds under the card guide: one line of their own
 * per card. The guide's sentences stay as they are.
 *
 * The line is the sign-off the reader already ends a card with (a Stamp, a
 * Slip, a Proverb, a Rule, a Want). Ruth and Pippin have no sign-off, and their
 * whole line for the card is short enough to stand in. Sable gives an order for
 * each kind of question instead, from sable-voice.js.
 */

import { splitSignature } from "./compose.js";
import { applySableVoice } from "./sable-voice.js";
import { VOICE as CASSIAN } from "./cassian-vetch.js";
import { VOICE as RUTH } from "./ruth-calloway.js";
import { VOICE as LYLE } from "./lyle-pasternak.js";
import { VOICE as MORWENNA } from "./morwenna.js";
import { VOICE as BARNABY } from "./barnaby.js";
import { VOICE as PIPPIN } from "./pippin.js";
import { VOICE as CAL } from "./cal-navarro.js";

const SABLE_ID = "sable_moreau";

const VOICES = new Map([CASSIAN, RUTH, LYLE, MORWENNA, BARNABY, PIPPIN, CAL].map(voice => [voice.profile.id, voice]));

/** The reader's line for a card, or "" for a reader who has none. */
export function cardVoice(readerId, cardId, isReversed) {
  const voice = VOICES.get(readerId);
  if (!voice) return "";
  const line = voice.line({ id: cardId }, isReversed);
  const { signature } = splitSignature(line, voice.signatureTag);
  return signature ? `${voice.signatureTag}: ${signature}` : line;
}

/**
 * Put the reader's line under every card of a guide reading.
 * @param {object} reading A guide reading from composeGuide
 * @param {string} readerId
 */
export function applyReaderVoice(reading, readerId) {
  if (!reading || !reading.guide) return reading;
  if (readerId === SABLE_ID) return applySableVoice(reading);
  const voice = VOICES.get(readerId);
  if (!voice) return reading;

  const voiceName = voice.profile.shortName || voice.profile.name;
  const cardReadings = reading.cardReadings.map(item => {
    const line = cardVoice(readerId, item.cardId, item.isReversed);
    return { ...item, voiceName, voice: line, reflection: `${item.reflection}\n${voiceName}: ${line}` };
  });
  return { ...reading, voiceName, cardReadings };
}
