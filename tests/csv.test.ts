import { describe, expect, it } from 'vitest'
import { decodeCsv, parseCsv, parseExamples } from '../src/lib/csv'

describe('parseExamples', () => {
  it('splits entries on ; and the word from its meaning on the first comma', () => {
    expect(parseExamples('学生, student; 学校, school, academy;')).toEqual([
      { word: '学生', meaning: 'student' },
      { word: '学校', meaning: 'school, academy' },
    ])
  })
  it('accepts Chinese punctuation and entries without a meaning', () => {
    expect(parseExamples('学生，student；学校')).toEqual([
      { word: '学生', meaning: 'student' },
      { word: '学校', meaning: '' },
    ])
  })
  it('is empty for an empty cell', () => expect(parseExamples('  ')).toEqual([]))
})

describe('parseCsv', () => {
  it('reads quoted cells, a BOM, reordered columns and Windows line endings', () => {
    const { cards, skipped } = parseCsv(
      '\uFEFFHanzi,ID,Meaning,Pinyin,Examples\r\n学,1,"to study, to learn",xué,"学生, student"\r\n',
    )
    expect(skipped).toEqual([])
    expect(cards).toEqual([
      { id: '1', hanzi: '学', pinyin: 'xué', meaning: 'to study, to learn', deck: '', examples: [{ word: '学生', meaning: 'student' }] },
    ])
  })
  it('keeps good rows and explains the bad ones by spreadsheet row', () => {
    const { cards, skipped } = parseCsv(
      'id,hanzi,pinyin,meaning\n1,一,yī,one\n1,二,èr,two\n3,,sān,three\n\n5,五,wǔ,five, extra\n6,六,liù,six\n',
    )
    expect(cards.map((c) => c.id)).toEqual(['1', '6'])
    expect(skipped.map((s) => s.row)).toEqual([3, 4, 6])
  })
  it('rejects a file without the required columns', () => {
    expect(() => parseCsv('hanzi,meaning\n一,one')).toThrow('id, pinyin')
    expect(() => parseCsv('')).toThrow()
  })
  it('rejects text that is not UTF-8', () => {
    expect(() => decodeCsv(new Uint8Array([0xd6, 0xd0, 0x2c]).buffer)).toThrow('UTF-8')
  })
})
