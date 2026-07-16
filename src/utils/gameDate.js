const getGameDateTime = (date, time) => {
  const dateStr = date instanceof Date ? date.toISOString().split('T')[0] : date;
  return new Date(`${dateStr}T${time}:00`);
};

const isGamePast = (date, time) => {
  return getGameDateTime(date, time) < new Date();
};

module.exports = { getGameDateTime, isGamePast };
