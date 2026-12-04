import type { ActionType, ElementKind, Rhythm } from './db'

export interface PresetAction {
  name: string
  type: ActionType
  target: number
  unit?: string
  rhythm: Rhythm
}

export interface Preset {
  key: string
  name: string
  blurb: string
  vision: string
  color: string
  element: ElementKind
  actions: PresetAction[]
}

const daily: Rhythm = { kind: 'daily' }
const weekly = (times: number): Rhythm => ({ kind: 'weekly', times })

export const PRESETS: Preset[] = [
  {
    key: 'body',
    name: 'Body',
    blurb: 'Fitness, food, energy',
    vision: 'I am strong, energetic, and at home in my body.',
    color: '#4f9a4a',
    element: 'tree',
    actions: [
      { name: 'Moved my body', type: 'check', target: 1, rhythm: daily },
      { name: 'Fruits & vegetables', type: 'count', target: 5, unit: 'servings', rhythm: daily },
      { name: 'Workout', type: 'check', target: 1, rhythm: weekly(3) },
      { name: 'Drank enough water', type: 'count', target: 8, unit: 'glasses', rhythm: daily },
    ],
  },
  {
    key: 'spirit',
    name: 'Spirit',
    blurb: 'Faith, prayer, stillness',
    vision: 'I live grounded, grateful, and connected to something bigger than me.',
    color: '#7b6cc4',
    element: 'sky',
    actions: [
      { name: 'Prayer / meditation', type: 'duration', target: 10, unit: 'min', rhythm: daily },
      { name: 'Gratitude', type: 'check', target: 1, rhythm: daily },
      { name: 'Scripture / sacred reading', type: 'check', target: 1, rhythm: daily },
      { name: 'Worship / community', type: 'check', target: 1, rhythm: weekly(1) },
    ],
  },
  {
    key: 'relationships',
    name: 'Relationships',
    blurb: 'Family, friends, community',
    vision: 'I am present and generous with the people I love.',
    color: '#d9577a',
    element: 'flowers',
    actions: [
      { name: 'Undistracted time with family', type: 'check', target: 1, rhythm: daily },
      { name: 'Reached out to a friend', type: 'check', target: 1, rhythm: weekly(3) },
      { name: 'Date night', type: 'check', target: 1, rhythm: weekly(1) },
      { name: 'Act of kindness', type: 'check', target: 1, rhythm: daily },
    ],
  },
  {
    key: 'craft',
    name: 'Skills & Craft',
    blurb: 'Learning, making, mastery',
    vision: 'I keep learning and make things I am proud of.',
    color: '#c7833a',
    element: 'tower',
    actions: [
      { name: 'Deliberate practice', type: 'duration', target: 20, unit: 'min', rhythm: daily },
      { name: 'Read to learn', type: 'duration', target: 15, unit: 'min', rhythm: daily },
      { name: 'Made / shipped something', type: 'check', target: 1, rhythm: weekly(2) },
    ],
  },
  {
    key: 'mind',
    name: 'Mind',
    blurb: 'Clarity, curiosity, calm',
    vision: 'My mind is clear, curious, and calm.',
    color: '#3a8cc4',
    element: 'river',
    actions: [
      { name: 'Journaled', type: 'check', target: 1, rhythm: daily },
      { name: 'Read', type: 'duration', target: 20, unit: 'min', rhythm: daily },
      { name: 'Screen-free hour', type: 'check', target: 1, rhythm: daily },
    ],
  },
  {
    key: 'rest',
    name: 'Rest',
    blurb: 'Sleep, sabbath, recovery',
    vision: 'I rest deeply and without guilt.',
    color: '#8ea3e6',
    element: 'stars',
    actions: [
      { name: '7+ hours of sleep', type: 'check', target: 1, rhythm: daily },
      { name: 'Unplugged evening', type: 'check', target: 1, rhythm: weekly(3) },
      { name: 'Sabbath / day of rest', type: 'check', target: 1, rhythm: weekly(1) },
    ],
  },
  {
    key: 'adventure',
    name: 'Adventure',
    blurb: 'Outdoors, newness, wonder',
    vision: 'I say yes to new places and experiences.',
    color: '#5e8a9c',
    element: 'mountains',
    actions: [
      { name: 'Time outdoors', type: 'duration', target: 30, unit: 'min', rhythm: daily },
      { name: 'Tried something new', type: 'check', target: 1, rhythm: weekly(1) },
    ],
  },
  {
    key: 'play',
    name: 'Play & Joy',
    blurb: 'Fun, laughter, delight',
    vision: 'There is laughter and play in my days.',
    color: '#2f6d7a',
    element: 'birds',
    actions: [
      { name: 'Did something just for fun', type: 'check', target: 1, rhythm: daily },
      { name: 'Played with the kids', type: 'check', target: 1, rhythm: daily },
    ],
  },
]

export const describeRhythm = (r: Rhythm) => {
  if (r.kind === 'daily') return 'daily'
  if (r.kind === 'weekly') return `${r.times}× / week`
  return r.days.map((d) => ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][d]).join(' ')
}

export const describeTarget = (a: { type: ActionType; target: number; unit?: string }) =>
  a.type === 'check' ? '' : `${a.target} ${a.unit ?? (a.type === 'duration' ? 'min' : '')}`.trim()
