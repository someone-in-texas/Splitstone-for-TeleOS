import type { Hero } from './world.ts'

// The bonus is the same in every room. The caption recalls the local route.
const amber: Record<string, string> = {
  'river.catch': 'Every amber fleck!',
  'river.skips': 'Amber trail complete!',
  'river.mill': 'All the mill’s amber!',
  'river.wagon': 'Every fleck aboard!',
  'pipes.quarry': 'Quarry picked clean!',
  'pipes.hollow': 'All the amber in both shafts!',
  'invoice.convey': 'Every fleck delivered!',
  'invoice.archive': 'All amber accounted for!',
  'carbon.print': 'A full set of flecks!',
  'carbon.offcut': 'Every last offcut!',
  'night.platform': 'All the platform amber!',
  'gallery.shutters': 'Amber collection complete!',
  'karst.steps': 'Every fleck on the steps!',
  'karst.rafts': 'Both banks swept clean!',
  'karst.glass': 'All the garden amber!',
  'post.shelves': 'Every shelf searched!',
  'post.rafts': 'All the amber in the post!',
  'spring.moss': 'Every fleck in the moss!',
  'spring.pipes': 'All four fountains swept!',
  'spring.crown': 'Every fleck on the mountain!',
}
export const amberBonus = (id: string) => (amber[id] ?? 'Every amber fleck!') + '   +15 XP'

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

// A second reading uses the original cast, cues and number of lines.
// A missing speech or an extra button press is a type error.
type Reading<T extends readonly unknown[]> = { [I in keyof T]: string }
export const readings: { [Id in SceneId]: Reading<(typeof script)[Id]>[] } = {
  'river.island': [
    ['Is that your island?', 'Part of it.', 'Where’s the rest?', 'Take a look under your feet.'],
    ['Did you grow up here?', 'Right on that island.', 'It looks tiny.', 'We were both bigger then.'],
  ],
  'river.claw': [
    ['A stone with perfect pitch! I have just the case for you.'],
    ['Hold that note, little specimen. I need to measure it.'],
  ],
  'river.tag': [
    ['V. Venn  /  Private Collection. Fragile. Hums in transit.'],
    ['Deliver to V. Venn’s Private Collection. If the box sings, leave it shut.'],
  ],
  'intro.river.sluice': [
    ['Pip’s seedpods went straight down that chute.', 'Three witnesses. All asking for breakfast.'],
  ],
  'intro.pipes.quarry': [
    [
      'Do all your columns come with corners?',
      'They cracked that way as the lava cooled and shrank.',
      'I’d count them with you, but my tuning fork’s on the far one. Could you fetch it?',
    ],
  ],
  'pipes.fork': [
    ['That’s my fork! Give those organ keys a good thump. They’ll bring the lift up.'],
    ['Hear that? The lift’s in tune. Now jump on the organ keys!'],
  ],
  'intro.invoice.press': [
    [
      'Any experience operating a large stamp?',
      'We’ve been on the other end of one.',
      'Good enough. Mind the handle.',
    ],
  ],
  'intro.invoice.copies': [
    [
      'Two copies. Two different addresses. One very busy forger.',
      'Better get that crystal off the paperwork.',
    ],
  ],
  'invoice.list': [
    [
      'P. Stone. Rerouted to PRIVATE COLLECTION. Four signatures and a dent.',
      'That’s Pip’s handwriting. We’d better hurry.',
    ],
  ],
  'invoice.destination': [['The new address is a private gallery. I’d know Venn’s stamp anywhere.']],
  'invoice.arrow': [['OVER HERE →   P.S. Passenger list tasted awful. There’s a spare.']],
  'invoice.payment': [
    ['Just one shipment! Accounts will be delighted. They can have half their money back.'],
  ],
  'intro.carbon.soot': [
    [
      'I lent Pip a pencil this long. It came back as a rubbing.',
      'Take it. You’ll need it at the shutter. Keep an eye out for the rest of the pencil.',
    ],
  ],
  'intro.carbon.prism': [
    [
      'A little chipped stone tapped all the way down my chute.',
      'Get it moving again and I’ll slip you through the back of a case.',
    ],
  ],
  'diamond.pella': [['That chip goes right through to the hollow inside. I bet that geode rings!']],
  'carbon.conducts': [
    [
      'Two fine samples of carbon.',
      'Why does only the pencil start the motor?',
      'The atoms fit together differently. In graphite, electrons can travel along the sheets.',
      'I’ll take a dozen pencils.',
    ],
  ],
  'intro.night.first': [
    [
      'Diamonds on the first local. Lost passengers on the second. Which are you?',
      'How much for a ticket on each?',
    ],
  ],
  'night.station': [
    ['Correction. This train now terminates at THE RIVER. Please keep PIP away from the sign.'],
    ['Next stop, THE RIVER. Would passenger PIP please return the destination board?'],
  ],
  'night.change': [
    ['All change! Brake crews, take the points. Points crews, take the brakes.'],
    ['Swap posts! If you had the brakes, work the points. Everyone else, brakes!'],
  ],
  'intro.gallery.cases': [
    [
      'Four river stones. A complete set.',
      'Count again. The fifth one’s been here all along.',
      'I got the screws loose! Look for the inspection marks.',
    ],
  ],
  'intro.gallery.sorter': [
    [
      'Everything that enters my sorter comes out in its proper place.',
      'Does the soup spoon know it lives with the forks?',
    ],
  ],
  'gallery.question': [
    [
      'All that tapping meant “let me out”?',
      'I scratched it on the glass.',
      'Oh. I gave the lettering its own little plaque.',
    ],
  ],
  'encore.rest': [
    ['Can we sit here till sunset?', 'Which one?'],
    ['Do you have plans for tomorrow?', 'I was thinking of getting a little rounder.'],
  ],
  'encore.knocks': [
    [
      'Pip, are you playing another verse?',
      'Both hands in the air. See?',
      'Those knocks came from under the river!',
    ],
  ],
  'karst.knocks': [
    [
      'Six knocks again. Right below us.',
      'Try ringing this bell.',
      'That’s the plug in a drain.',
      'Well, pull it and see who answers.',
    ],
  ],
  'karst.boat': [
    [
      'There’s a letter tucked into this paper boat.',
      '“To the Mountain.” No house number?',
      'Listen by the crack. The knocking’s louder here.',
    ],
  ],
  'karst.well': [
    [
      'A fork fell in here once. I found it in a spring a mile away.',
      'How did you know it was yours?',
      'It was still playing my note. Keep those pumps going!',
    ],
  ],
  'karst.route': [
    [
      'Who’s the letter for, Pip?',
      '“To whoever’s knocking. Expect company.”',
      'Light every pier so they can follow us.',
    ],
  ],
  'karst.rain': [
    [
      'Those drops sound just like the knocks!',
      'Strike one here. Look across for the sign that tells you which drop comes next.',
    ],
  ],
  'karst.door': [
    [
      'It says POST on the glass.',
      'Pip, you’d fit right through that slot.',
      'No more shipping Pip. We’re using the door.',
    ],
  ],
  'karst.purl': [
    [
      'Six knocks means registered mail! I was about to leave a slip.',
      'Did my letter get through?',
      'My very first! Purl, postmaster. Any chance you could sign for a mountain?',
      'Pass the pen.',
    ],
  ],
  'post.returns': [
    [
      'One invitation to the Lantern Run, addressed to the Mountain. We send one every year.',
      'Every year it sails back to my desk.',
      'That whole inlet is full of invitations!',
      'I’ve been at this desk a long time.',
    ],
  ],
  'post.shelves': [
    [
      'Purl, let’s see the address on the first invitation.',
      'Top shelf. Look under M.',
      'For Mountain?',
      'For Mislaid.',
    ],
  ],
  'post.date': [
    [
      'What year did you send this?',
      'The date’s carved under the desk.',
      'Right next to the fossil of your predecessor.',
    ],
  ],
  'post.address': [
    ['The Mountain in one picture, its front step in the other.', 'The ink’s faded. Let’s print them again.'],
  ],
  'post.mountain': [
    [
      'That doorstep! We play catch on it!',
      'Our island used to be the Mountain?',
      'The river carried a little away each year.',
      'Purl, I think some of your guests beat us here.',
    ],
  ],
  'post.ink': [
    [
      'Where do I send the rest?',
      'How many pebbles can you count on that gravel bar?',
      'I’d better open the big jar of ink.',
    ],
  ],
  'post.seal': [
    [
      'Read me that address one last time.',
      'To Every Pebble on Both Banks of the River.',
      'Save a few for the ones still swimming.',
    ],
  ],
  'post.invite': [
    [
      '“One light per guest. Kindly arrive a little bit hungry.”',
      'Only a little?',
      'I ordered supper for one mountain.',
    ],
  ],
  'spring.moss': [
    [
      'That patch of sun is where the stream comes out again.',
      'I used to see the island from that spring!',
      'The river’s moved. Time to redraw the postal route.',
    ],
  ],
  'spring.pipes': [
    ['Four pumps to get these boats afloat!', 'Why’s the water coming back this way?', 'Return post.'],
  ],
  'spring.crown': [['The hillside’s covered in tiny envelopes!', 'Quick, grab one before it sails past!']],
  'spring.replies': [
    [
      '“Dear Postmaster, I meet nearly all the requirements.”',
      '“Would you admit one non-pebble? Sincerely, Vera Venn.”',
      'Look, she put the return postage on her hat.',
    ],
  ],
  'spring.bells': [['Replies coming down both streams at once!', 'Better ring both sets of bells!']],
  'spring.arrival': [
    [
      'Which pile does Vera Venn go in?',
      'G for Guest. Right up front.',
      'I’ve always wondered what it feels like to be filed.',
    ],
  ],
  'spring.parade': [
    [
      'Five sheets, five lights. That’s the lot.',
      'This one’s yours, Purl.',
      'I’ve never left the desk for the Run.',
      'Room for two on mine. Hop in.',
    ],
  ],
  'spring.supper': [
    [
      'Same time next year?',
      'Six knocks and we’ll be here.',
      'Or ring the bell. I’m putting one in upstairs.',
    ],
    ['How shall I reach you next year?', 'Six knocks on the riverbed.', 'Better yet, come up for supper.'],
  ],
}

export function dialogue(id: SceneId, party: Hero[], lead: number, visit = 0): Bubble[] {
  const take = visit % (readings[id].length + 1)
  const alternate = readings[id][take - 1]
  const prefix = take ? id + '.v' + take : id
  return script[id].map(([who, original], index) => {
    const text = alternate?.[index] ?? original
    const role = who === 'lead' ? lead : who
    const speaker = typeof role === 'number' ? party[role].name : cast[role]
    return { line: prefix + '.' + index, role, speaker, text }
  })
}

export type Notice = string | readonly [string, ...string[]]
// Share counters across rooms and retries in one file session. Saved
// conversations keep their exact words, and puzzle seeds stay independent.
export class Story {
  private visits = new Map<string, number>()
  private next(key: string, first = 0) {
    const count = this.visits.get(key) ?? first
    this.visits.set(key, count + 1)
    return count
  }
  chat(id: SceneId, party: Hero[], lead: number, replay: boolean) {
    return dialogue(id, party, lead, this.next(id, replay ? 1 : 0))
  }
  notice(s: Notice) {
    return typeof s === 'string' ? s : s[this.next(s[0]) % s.length]
  }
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
