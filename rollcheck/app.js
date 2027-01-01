import {compare,ids,csv} from './compare.js'
const $ = id => document.getElementById(id)
const labels = {missing:'Missing',review:'Review',unknown:'Unknown',matched:'Matched'}
const hints = {
  missing:'On roster, no submission',
  review:'Repeated ID or name mismatch',
  unknown:'Submission outside roster',
  matched:'One submission per roster ID'
}
let report, active, offset
const size = 50
function reset() {
  report = null
  $('report').hidden = true
  $('error').textContent = ''
  $('manual').value = ''
  $('manual').hidden = true
  document.querySelector('tbody').replaceChildren()
  $('none').disabled = Boolean($('work').value.trim())
  if ($('none').disabled) $('none').checked = false
  for (const [field,badge] of [['roster','nr'],['work','nw']]) {
    const n = $(field).value.split('\n').filter(x=>x.trim()).length
    $(badge).textContent = n + (n===1?' row':' rows')
  }
}
$('editor').oninput = reset
$('example').onclick = () => {
  if (($('roster').value || $('work').value) && !confirm('Replace both lists with the example?')) return
  $('roster').value = '001\tAsha\n002\tBina\n003\tDev\n004\tKiran\n005\tTara'
  $('work').value = '००१\tAsha\n003\n003\n004\tKiran\n009'
  $('none').checked = $('ignore').checked = false
  run()
}
$('clear').onclick = () => {
  if (($('roster').value || $('work').value) && !confirm('Clear both lists and the report?')) return
  $('roster').value = $('work').value = ''
  $('none').checked = $('ignore').checked = false
  reset()
  $('roster').focus()
}
function run() {
  reset()
  try {
    report = compare($('roster').value, $('work').value, {ignoreCase:$('ignore').checked,emptyOK:$('none').checked})
  } catch (e) {
    $('error').textContent = e.message
    return
  }
  $('report').hidden = false
  $('groups').replaceChildren()
  for (const [key,label] of Object.entries(labels)) {
    const button = document.createElement('button')
    const number = document.createElement('b')
    number.textContent = report[key].length
    button.append(number,' '+label)
    button.dataset.key = key
    button.onclick = () => show(key)
    $('groups').append(button)
  }
  show(Object.keys(labels).find(key=>report[key].length))
  $('heading').focus({preventScroll:true})
  $('report').scrollIntoView({block:'start'})
}
$('run').onclick = run
function show(key, start=0) {
  active = key
  offset = start
  $('notice').textContent = ''
  $('manual').hidden = true
  $('detail').textContent = hints[key]
  for (const button of $('groups').children) button.setAttribute('aria-pressed',String(button.dataset.key===key))
  const rows = report[key]
  $('copy').disabled = !rows.length
  $('copy').textContent = 'Copy '+key+' IDs'
  const body = document.querySelector('tbody')
  body.replaceChildren()
  for (const item of rows.slice(start,start+size)) {
    const row = body.insertRow()
    for (const field of ['id','name','roster','submissions','note']) row.insertCell().textContent = item[field] || '—'
  }
  $('prev').hidden = $('next').hidden = rows.length <= size
  $('prev').disabled = !start
  $('next').disabled = start+size >= rows.length
  $('page').textContent = rows.length ? (start+1)+'–'+Math.min(start+size, rows.length)+' of '+rows.length : 'No IDs in this group.'
}
$('prev').onclick = () => show(active,offset-size)
$('next').onclick = () => show(active,offset+size)
$('copy').onclick = async () => {
  const original = report, group = active
  const text = ids(report[group])
  try {
    await navigator.clipboard.writeText(text)
    if(original===report && group===active) $('notice').textContent = 'Copied all '+report[group].length+' IDs in this group.'
  } catch {
    if(original!==report || group!==active) return
    $('notice').textContent = 'Select and copy these IDs manually.'
    $('manual').hidden = false
    $('manual').value = text
    $('manual').select()
  }
}
$('download').onclick = () => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\uFEFF',csv(report)],{type:'text/csv;charset=utf-8'}))
  link.download = 'rollcheck.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
reset()
