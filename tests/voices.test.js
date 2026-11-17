/**
 * Every built-in reader adds a line of their own under the card guide.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TAROT_DECK } from '../js/cards.js';
import { composeGuide } from '../js/card-guide.js';
import { getPositions } from '../js/spreads.js';
import { READERS } from '../js/readers/index.js';
import { sableOrders } from '../js/readers/sable-voice.js';
import { applyReaderVoice, cardVoice } from '../js/readers/voices.js';

// The sign-off each reader ends a card with. Ruth and Pippin have none: their whole line is short.
const TAGS = {
  cassian_vetch: 'Stamp',
  lyle_pasternak: 'Slip',
  morwenna_ravenscroft: 'Proverb',
  barnaby: 'Rule',
  cal_navarro: 'Want',
  ruth_calloway: '',
  pippin: ''
};

function guideFor(cardId, isReversed, inquiry) {
  const card = TAROT_DECK.find(item => item.id === cardId);
  return composeGuide({
    question: 'should I quit my job?',
    cards: [{ card, isReversed, position: getPositions('single')[0] }]
  }, inquiry);
}

test('every built-in reader but Sable has a line for every card, both ways up', () => {
  const others = READERS.filter(reader => reader.id !== 'sable_moreau');
  assert.deepEqual(others.map(reader => reader.id).sort(), Object.keys(TAGS).sort());

  for (const reader of others) {
    const tag = TAGS[reader.id];
    for (const card of TAROT_DECK) {
      for (const isReversed of [false, true]) {
        const line = cardVoice(reader.id, card.id, isReversed);
        const where = `${reader.id} ${card.id} ${isReversed ? 'reversed' : 'upright'}`;
        assert.equal(typeof line, 'string', where);
        assert.ok(line.length >= 20, where);
        assert.ok(line.length <= 240, `${where} is ${line.length} characters`);
        if (tag) assert.ok(line.startsWith(`${tag}: `), `${where}: ${line}`);
      }
      // Morwenna keeps one proverb per card. Everyone else says something different reversed.
      if (reader.id !== 'morwenna_ravenscroft') {
        assert.notEqual(cardVoice(reader.id, card.id, false), cardVoice(reader.id, card.id, true), `${reader.id} ${card.id}`);
      }
    }
  }
});

test('a reader with no line of their own says nothing', () => {
  assert.equal(cardVoice('example_reader', 'maj_00', false), '');
  assert.equal(cardVoice('sable_moreau', 'maj_00', false), '');
});

test('the line goes under the guide and the guide stays as it was', () => {
  const guide = guideFor('maj_00', false, 'work');
  assert.equal(guide.cardReadings[0].voice, undefined);

  const voiced = applyReaderVoice(guide, 'cassian_vetch');
  const [plain] = guide.cardReadings;
  const [item] = voiced.cardReadings;
  assert.equal(item.voiceName, 'Cassian');
  assert.equal(item.voice, cardVoice('cassian_vetch', 'maj_00', false));
  assert.equal(item.about, plain.about);
  assert.deepEqual(item.lead, plain.lead);
  assert.deepEqual(item.keywords, plain.keywords);
  assert.equal(item.reflection, `${plain.reflection}\nCassian: ${item.voice}`);
  assert.equal(voiced.opening, guide.opening);
  assert.equal(voiced.closingBenediction, guide.closingBenediction);
});

test('Sable still gives an order for each kind of question', () => {
  const voiced = applyReaderVoice(guideFor('maj_00', false, 'work'), 'sable_moreau');
  assert.equal(voiced.cardReadings[0].lead.voice, sableOrders('maj_00', false).work);
  assert.equal(voiced.cardReadings[0].voice, undefined);
  assert.ok(voiced.voiceNote.includes('Stop means stop'));
});

test('a custom reader, or a reading that is not the guide, is left alone', () => {
  const guide = guideFor('maj_00', true, 'general');
  assert.equal(applyReaderVoice(guide, 'example_reader'), guide);
  const own = { cardReadings: [{ cardId: 'maj_00', isReversed: false, reflection: 'Mine.' }] };
  assert.equal(applyReaderVoice(own, 'cassian_vetch'), own);
});
