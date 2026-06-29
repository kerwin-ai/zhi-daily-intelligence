import { config } from "../config.js";

function partsFor(date, timeZone = config.timezone) {
  const formatter = new Intl.DateTimeFormat("en-MY", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  return Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value])
  );
}

export function getMalaysiaNow(reference = new Date()) {
  const p = partsFor(reference, config.timezone);
  const date = `${p.year}-${p.month}-${p.day}`;
  const time = `${p.hour}:${p.minute}:${p.second}`;
  return {
    timezone: config.timezone,
    date,
    time,
    isoLocal: `${date}T${time}+08:00`,
    displayDate: new Intl.DateTimeFormat("en-MY", {
      timeZone: config.timezone,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(reference),
    displayTime: new Intl.DateTimeFormat("en-MY", {
      timeZone: config.timezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short"
    }).format(reference),
    utcIso: reference.toISOString()
  };
}

export function todayMalaysiaDate(reference = new Date()) {
  return getMalaysiaNow(reference).date;
}

export function localTimeToMinutes(hhmm) {
  const [hours, minutes] = String(hhmm).split(":").map(Number);
  return hours * 60 + minutes;
}

export function isWithinQuietHours(nowHHMM, startHHMM, endHHMM) {
  const now = localTimeToMinutes(nowHHMM);
  const start = localTimeToMinutes(startHHMM);
  const end = localTimeToMinutes(endHHMM);
  if (start === end) return false;
  if (start < end) return now >= start && now < end;
  return now >= start || now < end;
}
