import { section1 } from './topics-1.js'
import { section2 } from './topics-2.js'
import { section3 } from './topics-3.js'
import { section4 } from './topics-4.js'
import { section5 } from './topics-5.js'
import { section6 } from './topics-6.js'
import { section7 } from './topics-7.js'
import { section8 } from './topics-8.js'
import { section9 } from './topics-9.js'

// Flat ordered list of every topic, in teaching order: how mail moves, then
// each authentication standard in the order you would deploy it, then the
// operational subjects that only make sense once the records are right.
export const topics = [
  ...section1, ...section2, ...section3, ...section4, ...section5,
  ...section6, ...section7, ...section8, ...section9,
]

// Grouped for the sidebar rail, preserving order.
export const groups = topics.reduce((acc, t, i) => {
  const g = acc.find((x) => x.name === t.group)
  const entry = { ...t, index: i }
  if (g) g.items.push(entry)
  else acc.push({ name: t.group, items: [entry] })
  return acc
}, [])
