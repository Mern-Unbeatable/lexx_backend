const parseCalendarDate = (value) => {
  if (!value) return null;

  const match = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  return new Date(Date.UTC(year, month - 1, day));
};

const getCalendarDateRange = (value) => {
  const start = parseCalendarDate(value);
  if (!start) return null;

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  return { gte: start, lt: end };
};

module.exports = {
  parseCalendarDate,
  getCalendarDateRange,
};
