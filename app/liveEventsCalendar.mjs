export const escapeCalendarText = value => String(value ?? '')
  .replace(/\\/g, '\\\\')
  .replace(/\r\n|\r|\n/g, '\\n')
  .replace(/;/g, '\\;').replace(/,/g, '\\,');
function stamp(value) {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) throw new Error('Invalid event date');
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}
function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  let out = '', current = '';
  for (const character of line) {
    if (encoder.encode(current + character).length > 75) {
      out += current + '\r\n';
      current = ' ';
    }
    current += character;
  }
  return out + current;
}
export function createLiveEventCalendar(event, { now = new Date(), url = 'https://rivyza.com/' } = {}) {
  const start = new Date(event.starts_at);
  const end = new Date(start.getTime() + 3600000);
  const id = String(event.id || '').replace(/[^a-zA-Z0-9-]/g, '');
  if (!id) throw new Error('Invalid event id');
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RIVYZA//LIVE Events//ES',
    'CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+id+'@rivyza.com',
    'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),
    'SUMMARY:'+escapeCalendarText(event.title),'DESCRIPTION:'+escapeCalendarText(event.description),
    'URL:'+String(url).replace(/[\r\n]/g,''),'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY',
    'DESCRIPTION:RIVYZA LIVE','END:VALARM','END:VEVENT','END:VCALENDAR'];
  return lines.map(foldCalendarLine).join('\r\n')+'\r\n';
}
export function toDatetimeLocal(value = new Date()) {
  const d = new Date(value);
  const pad = n => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
}
