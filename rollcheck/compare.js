// Stable roster order. Track all original row numbers for manual review.
export function compare(roster, submissions, {ignoreCase = false, emptyOK = false} = {}) {
  function parse(input, label) {
    if (input.length > 1000000) throw Error(label + ' exceeds 1 million characters.')
    const records = new Map()
    let count = 0
    input.split(/\r\n?|\n/).forEach((line, index) => {
      if (!line.trim()) return
      const [raw, ...columns] = line.split('\t')
      const id = raw.trim()
      const problem = message => { throw Error(label + ', row ' + (index + 1) + ' — ' + message) }
      if (!id) problem('missing ID in the first column.')
      if (/[,;"]/.test(id)) problem('paste spreadsheet cells separated by tabs, or one ID per line.')
      if (/\s|[\p{Cc}\p{Cf}]/u.test(id)) problem('use a single ID without spaces or hidden characters.')
      if (id.length > 120) problem('ID exceeds 120 characters.')
      if (columns.length > 1) problem('paste only ID and optional name.')
      if (++count > 10000) throw Error(label + ' exceeds 10,000 entries.')
      const name = (columns[0] || '').trim().replace(/\s+/g,' ')
      if (name.length > 160) problem('name exceeds 160 characters.')
      const digits = id.normalize('NFC').replace(/[०-९]/g, d => d.charCodeAt(0) - 2406)
      const key = ignoreCase ? digits.toLowerCase() : digits
      if (!records.has(key)) records.set(key, [])
      records.get(key).push({id, name, row:index + 1})
    })
    return records
  }
  const expected = parse(roster, 'Roster')
  const received = parse(submissions, 'Submissions')
  if (!expected.size) throw Error('Add your roster first.')
  if (!received.size && !emptyOK) throw Error('Add submissions or confirm that none came in.')
  const result = {missing:[], review:[], unknown:[], matched:[]}
  for (const key of new Set([...expected.keys(), ...received.keys()])) {
    const a = expected.get(key) || [], b = received.get(key) || []
    const reasons = []
    if (a.length > 1) reasons.push('Repeated roster ID')
    if (b.length > 1) reasons.push('Repeated submission')
    const names = new Set([...a,...b].map(x=>x.name.normalize('NFC').toLowerCase()).filter(Boolean))
    if (names.size > 1) reasons.push('Different names')
    const item = {
      id:(a[0] || b[0]).id,
      name:[...new Set([...a,...b].map(x=>x.name).filter(Boolean))].join(' / '),
      roster:a.map(x=>x.row).join(', '),
      submissions:b.map(x=>x.row).join(', '),
      note:reasons.join(' · ')
    }
    const group = !a.length ? 'unknown' : reasons.length ? 'review' : b.length ? 'matched' : 'missing'
    result[group].push(item)
  }
  return result
}

// Prefix possible spreadsheet formula triggers in user-supplied text.
const safe = value => /^[=+@\-\uFF1D\uFF0B\uFF0D\uFF20]/u.test(value) ? "'" + value : value
export function ids(rows) {
  return rows.map(row=>safe(row.id)).join('\n')
}
export function csv(result) {
  const lines = [['Status','ID','Name','Roster rows','Submission rows','Notes']]
  for (const [group,rows] of Object.entries(result)) {
    for (const r of rows) lines.push([group,r.id,r.name,r.roster,r.submissions,r.note])
  }
  return lines.map(row=>row.map(v=>'"'+safe(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
