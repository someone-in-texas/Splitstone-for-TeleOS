import type { Hero } from './world.ts'

// The script addresses cast members and stable rock IDs, never the
// player's editable name. A saved bubble also keeps its original text.
export const cast = {
  pip: 'Pip',
  venn: 'Vera Venn',
  orr: 'Orr the surveyor',
  clerk: 'Clerk',
  nell: 'Nell the engraver',
  pella: 'Pella the sorter',
  via: 'Via the guard',
  speaker: 'Rail speaker',
  invoice: 'Passenger list',
  tag: 'Shipping tag',
  scratch: 'Pip’s scratches',
  purl: 'Purl the postmaster',
} as const
export type Role = keyof typeof cast | number
export type Bubble = { speaker: string; text: string; role?: Role; line?: string }
export const script = {
  'intro.river.sluice': [
    [0, 'Pip left a trail of seedpods.'],
    [1, 'Those ducklings look like very competitive witnesses.'],
  ],
  'intro.pipes.quarry': [
    [2, 'Who made all these straight cuts?'],
    ['orr', 'Nobody cut those. The lava shrank as it cooled.'],
    ['orr', 'My tuning fork landed on the last column. Any good at jumping?'],
  ],
  'intro.invoice.press': [
    ['clerk', 'Declare any sharp edges?'],
    [3, 'All of us.'],
    ['clerk', 'Excellent. I’ll let you handle the stamp.'],
  ],
  'intro.invoice.copies': [
    ['clerk', 'Somebody forged a destination. Twice.'],
    [1, 'Have you tried taking the crystal off the printer?'],
  ],
  'intro.carbon.soot': [
    ['nell', 'Pip borrowed my pencil. Shortened it by half.'],
    ['nell', 'This rubbing will help you past a shutter. Get my pencil back, all right?'],
  ],
  'intro.carbon.prism': [
    ['pella', 'A chipped stone is still a stone. This one kept tapping.'],
    ['pella', 'Fix my chute and I can send you through the back of a case.'],
  ],
  'intro.night.first': [
    [
      'via',
      'We run two locals. One carries diamonds. The other carries people who get off at the wrong stop.',
    ],
    [0, 'We’ll take both.'],
  ],
  'intro.gallery.cases': [
    ['venn', 'Four new acquisitions. All from a single river.'],
    [3, 'Five. And we’re a traveling exhibition.'],
    ['pip', 'I loosened the screws. Check the inspection marks!'],
  ],
  'intro.gallery.sorter': [
    ['venn', 'My sorter has never misplaced a specimen.'],
    [2, 'Then why is the return bin full of forks?'],
  ],
  'night.change': [['via', 'Change ends! Brakes take the points, points take the brakes.']],
  'night.station': [['speaker', 'Passenger PIP has changed the destination to THE RIVER. Again.']],
  'invoice.list': [
    [
      'invoice',
      'P. Stone. Destination changed to PRIVATE COLLECTION. Signed by four scratches and a very small fifth.',
    ],
    [2, 'That last mark means “hurry”.'],
  ],
  'pipes.fork': [['orr', 'Wonderful! Now hit those keys hard. The lift runs on an old pipe organ.']],
  'diamond.pella': [['pella', 'A chipped geode! Its hollow middle would make a lovely resonator.']],
  'invoice.destination': [
    ['clerk', 'Someone changed the destination to a private gallery. That stamp is Venn’s.'],
  ],
  'carbon.conducts': [
    ['venn', 'Those are both carbon.'],
    ['lead', 'Then why does the cheap one work?'],
    ['venn', 'Different arrangement of the atoms. Graphite conducts.'],
    ['lead', 'How much for the pencil?'],
  ],
  'invoice.arrow': [['scratch', 'THIS WAY →   P.S. I ate the passenger list. Check the copy.']],
  'invoice.payment': [['clerk', 'One shipment? Good. You can tell Accounts. They’ve paid for both.']],
  'river.tag': [['tag', 'V. Venn  /  Private Collection. Keep upright. Do not teach to sing.']],
  'river.island': [
    ['lead', 'How long have you been here?'],
    ['pip', 'See that island?'],
    ['lead', 'Yes.'],
    ['pip', 'It was a mountain.'],
  ],
  'river.claw': [['venn', 'A singing stone! Finally, something nobody else has.']],
  'gallery.question': [
    ['venn', 'You were asking to leave? I thought that was a very small clock.'],
    ['pip', 'I left you a note.'],
    ['venn', 'Yes. I catalogued it under E.'],
  ],
  'encore.rest': [
    [0, 'Let’s stay here for a while.'],
    ['pip', 'I have a few million years free.'],
  ],
  'encore.knocks': [
    [3, 'Pip?'],
    ['pip', 'That wasn’t me.'],
    [2, 'Then who’s knocking under the riverbed?'],
  ],
  'karst.knocks': [
    [2, 'Six more knocks. Whoever it is, they’re still under the river.'],
    ['pip', 'Here’s a doorbell.'],
    [0, 'Pip, that’s a drain.'],
    ['pip', 'It can be two things.'],
  ],
  'karst.boat': [
    [1, 'A paper boat! With a letter in it.'],
    ['pip', '“To the Mountain.” That narrows it down.'],
    [3, 'The knocks are coming up through that crack.'],
  ],
  'karst.well': [
    ['orr', 'I dropped a fork in this stream once. It came up a mile away in a spring.'],
    [2, 'Did you drop it on purpose?'],
    ['orr', 'On the third try. Mind the pumps!'],
  ],
  'karst.route': [
    ['lead', 'Pip, what are you writing?'],
    ['pip', '“Dear Downstairs, we’re on our way.”'],
    ['pip', 'If we light every pier, they’ll know where to find us.'],
  ],
  'karst.rain': [
    [3, 'There’s that sound again!'],
    [0, 'One of us knocks. The other side shows where to hit the next drop.'],
  ],
  'karst.door': [
    ['pip', 'There’s a little window marked POST.'],
    [1, 'And a slot just big enough for a rock.'],
    [2, 'You’re still on the passenger list. We are NOT mailing you.'],
  ],
  'karst.purl': [
    ['purl', 'Six knocks for a registered letter. Took you long enough!'],
    ['pip', 'Did you get my note?'],
    ['purl', 'First one I’ve ever had. I’m Purl, postmaster. Can you sign for a mountain?'],
    ['lead', 'We can try.'],
  ],
  'post.returns': [
    ['purl', 'Every year we send the Mountain an invitation to the Lantern Run.'],
    ['purl', 'Every year its boat comes right back.'],
    [3, 'That backwater’s full of boats!'],
    ['purl', 'Yes. I’m very good at my half of the trip.'],
  ],
  'post.shelves': [
    ['clerk', 'Purl! Have you checked the address on the original?'],
    ['purl', 'It’s on the top shelf. Filed under M.'],
    [1, 'Mountain?'],
    ['purl', 'Missing.'],
  ],
  'post.date': [
    ['lead', 'How old is this invitation?'],
    ['purl', 'It came with the desk.'],
    [2, 'The desk has a fossil of the last postmaster.'],
  ],
  'post.address': [
    ['pip', 'Two pictures. One of the Mountain, one of its doorstep.'],
    [3, 'They’re almost gone. Can we put the ink back?'],
  ],
  'post.mountain': [
    ['pip', 'I know that step! It’s our island!'],
    [0, 'You said it used to be a mountain.'],
    ['pip', 'It was. A little more of it went down the river every year.'],
    [1, 'Purl, some of your guests are already here.'],
  ],
  'post.ink': [
    ['purl', 'And the others?'],
    [2, 'Have you seen how many pebbles live on that bar?'],
    ['purl', 'Oh dear. We’ll need more ink.'],
  ],
  'post.seal': [
    ['purl', 'You’re quite sure about this new address?'],
    ['pip', 'Every Pebble, Both Banks, The River.'],
    [3, 'And the ones in the middle.'],
  ],
  'post.invite': [
    ['purl', '“Please bring one light and a very small appetite.”'],
    [1, 'How small?'],
    ['purl', 'I have been catering for one mountain.'],
  ],
  'spring.moss': [
    ['orr', 'There’s daylight ahead. See where the stream comes back out?'],
    ['purl', 'That spring USED to face the island.'],
    ['orr', 'Rivers move. The post office could use a new map.'],
  ],
  'spring.pipes': [
    ['purl', 'We’ll need all four pumps for the launch.'],
    ['lead', 'Does the current always turn around in the middle?'],
    ['purl', 'Only on the way back.'],
  ],
  'spring.crown': [
    [3, 'Hundreds of little envelopes, coming down the hill!'],
    ['pip', 'Catch one!'],
  ],
  'spring.replies': [
    ['venn', '“Dear Purl, I am not technically a pebble.”'],
    ['venn', '“May I come anyway? Yours, Vera Venn.”'],
    ['pip', 'She sent a stamped, self-addressed hat.'],
  ],
  'spring.bells': [
    ['purl', 'Two streams of replies!'],
    [0, 'Let’s ring them all in.'],
  ],
  'spring.arrival': [
    ['purl', 'Now where do I put this Venn?'],
    ['pip', 'File her under G. For Guest.'],
    ['venn', 'How very nice to be on that side of a label.'],
  ],
  'spring.parade': [
    ['purl', 'Five sheets of paper. Five little lights.'],
    ['pip', 'I saved one for you, Purl.'],
    ['purl', 'But I’m always at the desk.'],
    ['pip', 'Then we’ll share mine.'],
  ],
  'spring.supper': [
    ['purl', 'Will you all come back next year?'],
    ['lead', 'Knock six times.'],
    ['pip', 'Or just come upstairs. We’re putting in a doorbell.'],
  ],
} as const satisfies Record<string, readonly (readonly [Role | 'lead', string])[]>
export type SceneId = keyof typeof script
export function dialogue(id: SceneId, party: Hero[], lead: number): Bubble[] {
  return script[id].map(([who, text], index) => {
    const role = who === 'lead' ? lead : who
    const speaker = typeof role === 'number' ? party[role].name : cast[role]
    return { line: id + '.' + index, role, speaker, text }
  })
}
export function validBubble(v: Record<string, unknown>) {
  const { role, line } = v
  return (
    typeof v.speaker === 'string' &&
    v.speaker.length < 50 &&
    typeof v.text === 'string' &&
    v.text.length < 300 &&
    (role === undefined ||
      (typeof role === 'number' && Number.isInteger(role) && role >= 0 && role < 4) ||
      (typeof role === 'string' && Object.hasOwn(cast, role))) &&
    (line === undefined || (typeof line === 'string' && line.length < 80 && /^[a-z0-9.]+$/.test(line)))
  )
}
